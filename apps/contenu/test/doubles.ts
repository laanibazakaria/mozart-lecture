import { randomBytes } from 'node:crypto';
import { Readable } from 'node:stream';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getModelToken } from '@nestjs/mongoose';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { configurerApplication } from '../src/application.js';
import { ChapitreDocument } from '../src/chapitres/chapitre.schema.js';
import { ChapitresModule } from '../src/chapitres/chapitres.module.js';
import type { ChapitreDecoupe } from '../src/chapitres/decoupage.js';
import { DepotChapitres } from '../src/chapitres/depot-chapitres.js';
import { lireConfiguration, type Configuration } from '../src/config.js';
import type {
  ChapitreTexte,
  ContenuImporte,
  Resultat,
  ResultatEnregistre,
} from '../src/contrats/contenu.js';
import {
  CLIENT_KAFKA,
  PublicationService,
} from '../src/evenements/publication.service.js';
import type { NouveauResultat } from '../src/resultats/depot-resultats.js';
import { DepotResultats } from '../src/resultats/depot-resultats.js';
import { ResultatDocument } from '../src/resultats/resultat.schema.js';
import { ResultatsModule } from '../src/resultats/resultats.module.js';
import {
  StockageAudio,
  type MetadonneesAudio,
} from '../src/resultats/stockage-audio.js';

export const CONFIGURATION = lireConfiguration({
  MONGO_URL: 'mongodb://sans-objet',
  TAILLE_MAX_FICHIER_MO: '1',
  TAILLE_MAX_AUDIO_MO: '1',
});

@Global()
@Module({
  providers: [
    {
      provide: ConfigService,
      useValue: { get: (nom: keyof Configuration) => CONFIGURATION[nom] },
    },
  ],
  exports: [ConfigService],
})
class ConfigEssai {}

const idMongo = (): string => randomBytes(12).toString('hex');

/** Collection chapitres en mémoire. */
export class ChapitresEnMemoire {
  readonly livres = new Map<string, ChapitreDecoupe[]>();

  async remplacer(
    livreId: string,
    chapitres: ChapitreDecoupe[],
  ): Promise<void> {
    this.livres.set(livreId, chapitres);
  }

  async lister(livreId: string) {
    return (this.livres.get(livreId) ?? []).map(
      ({ numero, titre, nbMots }) => ({
        numero,
        titre,
        nbMots,
      }),
    );
  }

  async trouver(
    livreId: string,
    numero: number,
  ): Promise<ChapitreTexte | null> {
    const c = this.livres.get(livreId)?.find((x) => x.numero === numero);
    return c
      ? { numero, titre: c.titre, nbMots: c.nbMots, livreId, texte: c.texte }
      : null;
  }
}

/** Collection resultats en mémoire, avec l'unicité de requeteId. */
export class ResultatsEnMemoire {
  readonly lignes: Resultat[] = [];
  /** Simule une demande identique qui insère juste avant nous. */
  devancer: NouveauResultat | undefined;

  async trouverParId(id: string): Promise<Resultat | null> {
    return this.lignes.find((r) => r.id === id) ?? null;
  }

  async trouverParRequete(
    requeteId: string,
  ): Promise<ResultatEnregistre | null> {
    const r = this.lignes.find((l) => l.requeteId === requeteId);
    return r ? enregistre(r) : null;
  }

  async inserer(champs: NouveauResultat): Promise<ResultatEnregistre | null> {
    if (this.devancer) {
      const autre = this.devancer;
      this.devancer = undefined;
      await this.inserer(autre);
    }
    if (this.lignes.some((l) => l.requeteId === champs.requeteId)) return null;
    const ligne: Resultat = {
      id: idMongo(),
      ...champs,
      creeLe: new Date().toISOString(),
    };
    this.lignes.push(ligne);
    return enregistre(ligne);
  }
}

const enregistre = (r: Resultat): ResultatEnregistre => ({
  resultatId: r.id,
  ...(r.mediaId ? { mediaId: r.mediaId } : {}),
});

/** Seau GridFS audios en mémoire. */
export class AudiosEnMemoire {
  readonly fichiers = new Map<
    string,
    { octets: Buffer; meta: MetadonneesAudio }
  >();
  readonly supprimes: string[] = [];

  async enregistrer(octets: Buffer, meta: MetadonneesAudio): Promise<string> {
    const id = idMongo();
    this.fichiers.set(id, { octets, meta });
    return id;
  }

  async taille(id: string): Promise<number | null> {
    return this.fichiers.get(id)?.octets.length ?? null;
  }

  ouvrir(id: string, debut: number, fin: number): Readable {
    const fichier = this.fichiers.get(id);
    if (!fichier) throw new Error(`fichier ${id} absent`);
    return Readable.from([fichier.octets.subarray(debut, fin + 1)]);
  }

  async supprimer(id: string): Promise<void> {
    this.fichiers.delete(id);
    this.supprimes.push(id);
  }
}

/** Publication Kafka : garde les événements, ou échoue à la demande. */
export class PublicationEnMemoire {
  readonly publies: ContenuImporte[] = [];
  enPanne = false;

  async publierContenuImporte(donnees: ContenuImporte): Promise<void> {
    if (this.enPanne) throw new Error('broker injoignable');
    this.publies.push(donnees);
  }
}

export interface Doubles {
  chapitres: ChapitresEnMemoire;
  resultats: ResultatsEnMemoire;
  audios: AudiosEnMemoire;
  publication: PublicationEnMemoire;
}

export function nouveauxDoubles(): Doubles {
  return {
    chapitres: new ChapitresEnMemoire(),
    resultats: new ResultatsEnMemoire(),
    audios: new AudiosEnMemoire(),
    publication: new PublicationEnMemoire(),
  };
}

/** Démarre le service, routes et réglages réels, sur MongoDB et Kafka en mémoire. */
export async function demarrer(
  doubles: Doubles,
): Promise<NestExpressApplication> {
  const module = await Test.createTestingModule({
    imports: [ConfigEssai, ChapitresModule, ResultatsModule],
  })
    .overrideProvider(getModelToken(ChapitreDocument.name))
    .useValue({})
    .overrideProvider(getModelToken(ResultatDocument.name))
    .useValue({})
    .overrideProvider(CLIENT_KAFKA)
    .useValue({})
    .overrideProvider(DepotChapitres)
    .useValue(doubles.chapitres)
    .overrideProvider(DepotResultats)
    .useValue(doubles.resultats)
    .overrideProvider(StockageAudio)
    .useValue(doubles.audios)
    .overrideProvider(PublicationService)
    .useValue(doubles.publication)
    .compile();
  const app = module.createNestApplication<NestExpressApplication>({
    logger: false,
  });
  configurerApplication(app, CONFIGURATION.TAILLE_MAX_FICHIER);
  return app.init();
}
