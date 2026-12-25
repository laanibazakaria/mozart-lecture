import { randomBytes, randomUUID } from 'node:crypto';
import mongoose, { type Connection, type Model } from 'mongoose';
import {
  ChapitreDocument,
  SchemaChapitre,
} from '../src/chapitres/chapitre.schema.js';
import type { ChapitreDecoupe } from '../src/chapitres/decoupage.js';
import { DepotChapitres } from '../src/chapitres/depot-chapitres.js';
import { DepotResultats } from '../src/resultats/depot-resultats.js';
import {
  ResultatDocument,
  SchemaResultat,
} from '../src/resultats/resultat.schema.js';
import { StockageAudio } from '../src/resultats/stockage-audio.js';

// Préfixe des collections d'essai : les vraies collections ne sont jamais touchées.
const PREFIXE = `essai_${randomBytes(6).toString('hex')}_`;

class StockageEssai extends StockageAudio {
  protected override readonly nomSeau = `${PREFIXE}audios`;
}

const chapitre = (
  numero: number,
  texte = `Texte ${numero}.`,
): ChapitreDecoupe => ({
  numero,
  titre: `Chapitre ${numero}`,
  texte,
  nbMots: texte.split(' ').length,
});

const lireTout = async (flux: NodeJS.ReadableStream): Promise<Buffer> => {
  const morceaux: Buffer[] = [];
  for await (const morceau of flux) morceaux.push(morceau as Buffer);
  return Buffer.concat(morceaux);
};

describe('contenu contre MongoDB', () => {
  let connexion: Connection;
  let chapitres: Model<ChapitreDocument>;
  let resultats: Model<ResultatDocument>;
  let depotChapitres: DepotChapitres;
  let depotResultats: DepotResultats;
  let audios: StockageAudio;

  beforeAll(async () => {
    const url = process.env.MONGO_URL;
    if (!url) throw new Error('MONGO_URL manquant : test arrêté');
    connexion = await mongoose
      .createConnection(url, { serverSelectionTimeoutMS: 5000 })
      .asPromise();
    chapitres = connexion.model(
      ChapitreDocument.name,
      SchemaChapitre,
      `${PREFIXE}chapitres`,
    );
    resultats = connexion.model(
      ResultatDocument.name,
      SchemaResultat,
      `${PREFIXE}resultats`,
    );
    depotChapitres = new DepotChapitres(chapitres);
    depotResultats = new DepotResultats(resultats);
    await depotChapitres.onModuleInit();
    await depotResultats.onModuleInit();
    audios = new StockageEssai(connexion);
  });

  afterAll(async () => {
    if (!connexion) return;
    const base = connexion.db;
    if (base) {
      for (const { name } of await base.listCollections().toArray()) {
        // Garde-fou : seulement les collections de cet essai.
        if (name.startsWith(PREFIXE)) await base.dropCollection(name);
      }
    }
    await connexion.close();
  });

  describe('chapitres', () => {
    it('a l’index unique { livreId, numero }', async () => {
      const index = await chapitres.collection.indexes();
      expect(index).toContainEqual(
        expect.objectContaining({
          key: { livreId: 1, numero: 1 },
          unique: true,
        }),
      );
      const livreId = randomUUID();
      const doc = { livreId, ...chapitre(1), importeLe: new Date() };
      await chapitres.create(doc);
      await expect(chapitres.create(doc)).rejects.toMatchObject({
        code: 11000,
      });
    });

    it('un réimport plus court supprime les chapitres en trop', async () => {
      const livreId = randomUUID();
      await depotChapitres.remplacer(livreId, [
        chapitre(1),
        chapitre(2),
        chapitre(3),
      ]);
      await depotChapitres.remplacer(livreId, [
        chapitre(1, 'Nouveau début.'),
        chapitre(2),
      ]);
      expect(await depotChapitres.lister(livreId)).toHaveLength(2);
      expect(await depotChapitres.trouver(livreId, 3)).toBeNull();
      expect(await depotChapitres.trouver(livreId, 1)).toMatchObject({
        texte: 'Nouveau début.',
      });
      expect(await chapitres.countDocuments({ livreId })).toBe(2);
    });

    it('ne touche pas aux chapitres d’un autre livre', async () => {
      const [a, b] = [randomUUID(), randomUUID()];
      await depotChapitres.remplacer(a, [chapitre(1), chapitre(2)]);
      await depotChapitres.remplacer(b, [chapitre(1)]);
      expect(await depotChapitres.lister(a)).toHaveLength(2);
    });

    it('liste dans l’ordre des numéros, sans le texte, quel que soit l’ordre d’écriture', async () => {
      // Sans l'index { livreId, numero }, MongoDB rend les documents dans l'ordre
      // d'écriture : seul le tri du dépôt peut les remettre dans l'ordre.
      const sansIndex = connexion.model(
        `${ChapitreDocument.name}SansIndex`,
        SchemaChapitre.clone().clearIndexes(),
        `${PREFIXE}chapitres_sans_index`,
      );
      await sansIndex.init();
      const livreId = randomUUID();
      await sansIndex.insertMany(
        [3, 1, 2].map((n) => ({
          livreId,
          ...chapitre(n),
          importeLe: new Date(),
        })),
      );
      expect(await new DepotChapitres(sansIndex).lister(livreId)).toEqual([
        { numero: 1, titre: 'Chapitre 1', nbMots: 2 },
        { numero: 2, titre: 'Chapitre 2', nbMots: 2 },
        { numero: 3, titre: 'Chapitre 3', nbMots: 2 },
      ]);
    });

    it('trouve un chapitre avec son texte ; null s’il est inconnu', async () => {
      const livreId = randomUUID();
      await depotChapitres.remplacer(livreId, [chapitre(1)]);
      expect(await depotChapitres.trouver(livreId, 1)).toEqual({
        numero: 1,
        titre: 'Chapitre 1',
        nbMots: 2,
        livreId,
        texte: 'Texte 1.',
      });
      expect(await depotChapitres.trouver(livreId, 2)).toBeNull();
      expect(await depotChapitres.trouver(randomUUID(), 1)).toBeNull();
    });
  });

  describe('résultats', () => {
    const nouveau = (requeteId = randomUUID()) => ({
      requeteId,
      livreId: randomUUID(),
      chapitre: 2,
      type: 'RESUME' as const,
      texte: 'Une phrase.',
    });

    it('a l’index unique sur requeteId', async () => {
      const index = await resultats.collection.indexes();
      expect(index).toContainEqual(
        expect.objectContaining({ key: { requeteId: 1 }, unique: true }),
      );
    });

    it('insère, puis renvoie null pour la même demande : un seul document', async () => {
      const champs = nouveau();
      const premier = await depotResultats.inserer(champs);
      expect(premier?.resultatId).toMatch(/^[0-9a-f]{24}$/);
      expect(await depotResultats.inserer(champs)).toBeNull();
      expect(
        await resultats.countDocuments({ requeteId: champs.requeteId }),
      ).toBe(1);
      expect(await depotResultats.trouverParRequete(champs.requeteId)).toEqual(
        premier,
      );
    });

    it('8 insertions simultanées de la même demande : une seule réussit', async () => {
      const champs = nouveau();
      const issues = await Promise.all(
        Array.from({ length: 8 }, () => depotResultats.inserer(champs)),
      );
      expect(issues.filter((r) => r !== null)).toHaveLength(1);
      expect(
        await resultats.countDocuments({ requeteId: champs.requeteId }),
      ).toBe(1);
    });

    it('relit un résultat par son id, avec mediaId pour un audio', async () => {
      const champs = { ...nouveau(), type: 'AUDIO' as const, texte: undefined };
      const mediaId = randomBytes(12).toString('hex');
      const r = await depotResultats.inserer({ ...champs, mediaId });
      expect(r).toEqual({ resultatId: expect.any(String) as string, mediaId });
      const lu = await depotResultats.trouverParId(r?.resultatId ?? '');
      expect(lu).toMatchObject({
        requeteId: champs.requeteId,
        type: 'AUDIO',
        mediaId,
      });
      expect(lu).not.toHaveProperty('texte');
      expect(
        await depotResultats.trouverParId(randomBytes(12).toString('hex')),
      ).toBeNull();
    });
  });

  describe('audio dans GridFS', () => {
    const octets = Buffer.from(
      Array.from({ length: 50_000 }, (_, i) => i % 251),
    );
    const meta = {
      requeteId: randomUUID(),
      livreId: randomUUID(),
      chapitre: 1,
    };

    it('enregistre, mesure, lit des plages bornes incluses, puis supprime', async () => {
      const id = await audios.enregistrer(octets, meta);
      expect(id).toMatch(/^[0-9a-f]{24}$/);
      expect(await audios.taille(id)).toBe(50_000);

      expect(await lireTout(audios.ouvrir(id, 0, 49_999))).toEqual(octets);
      expect(await lireTout(audios.ouvrir(id, 1000, 1999))).toEqual(
        octets.subarray(1000, 2000),
      );
      // Le dernier octet seul : le piège de end, qui exclut sa borne dans GridFS.
      expect(await lireTout(audios.ouvrir(id, 49_999, 49_999))).toEqual(
        octets.subarray(49_999),
      );

      await audios.supprimer(id);
      expect(await audios.taille(id)).toBeNull();
    });

    it('range le fichier dans le seau d’essai, avec ses métadonnées', async () => {
      const id = await audios.enregistrer(octets, meta);
      const fichier = await connexion.db
        ?.collection(`${PREFIXE}audios.files`)
        .findOne({ _id: new mongoose.Types.ObjectId(id) });
      expect(fichier?.metadata).toEqual({ ...meta, contentType: 'audio/wav' });
    });
  });
});
