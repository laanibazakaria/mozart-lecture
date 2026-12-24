import { Injectable, Logger } from '@nestjs/common';
import { Probleme } from '../commun/probleme.js';
import type { Resultat, ResultatEnregistre } from '../contrats/contenu.js';
import { DepotResultats } from './depot-resultats.js';
import type { AudioDto, ResumeDto } from './resultats.dto.js';
import { StockageAudio } from './stockage-audio.js';

export const ID_MONGO = /^[0-9a-f]{24}$/i;

/** Résultat d'un enregistrement : cree vaut false si la demande en avait déjà un (200). */
export interface Enregistrement {
  cree: boolean;
  resultat: ResultatEnregistre;
}

@Injectable()
export class ResultatsService {
  private readonly journal = new Logger(ResultatsService.name);

  constructor(
    private readonly depot: DepotResultats,
    private readonly audios: StockageAudio,
  ) {}

  async lire(id: string): Promise<Resultat> {
    const resultat = ID_MONGO.test(id)
      ? await this.depot.trouverParId(id)
      : null;
    if (!resultat) throw new Probleme(404, `Aucun résultat ${id}.`);
    return resultat;
  }

  /** Idempotent sur requeteId : un message Kafka traité deux fois ne crée qu'un résultat. */
  async enregistrerResume(corps: ResumeDto): Promise<Enregistrement> {
    const existant = await this.depot.trouverParRequete(corps.requeteId);
    if (existant) return { cree: false, resultat: existant };
    const { requeteId, livreId, chapitre, type, texte } = corps;
    const nouveau = await this.depot.inserer({
      requeteId,
      livreId,
      chapitre,
      type,
      texte,
    });
    return nouveau
      ? this.cree(corps.requeteId, nouveau)
      : this.dejaLa(corps.requeteId);
  }

  /**
   * Idempotent sur requeteId. Le fichier est rangé dans GridFS avant le résultat ; si une
   * demande identique l'a devancé, ou si l'insertion échoue, ce fichier est supprimé.
   */
  async enregistrerAudio(
    champs: AudioDto,
    octets: Buffer | undefined,
  ): Promise<Enregistrement> {
    if (octets === undefined) {
      throw new Probleme(400, 'Fichier WAV attendu dans le champ « fichier ».');
    }
    if (!estWav(octets)) {
      throw new Probleme(
        400,
        "Le fichier n'est pas un WAV (en-tête RIFF/WAVE).",
      );
    }
    const existant = await this.depot.trouverParRequete(champs.requeteId);
    if (existant) return { cree: false, resultat: existant };

    const { requeteId, livreId, chapitre, type } = champs;
    const mediaId = await this.audios.enregistrer(octets, {
      requeteId,
      livreId,
      chapitre,
    });
    let nouveau: ResultatEnregistre | null;
    try {
      nouveau = await this.depot.inserer({
        requeteId,
        livreId,
        chapitre,
        type,
        mediaId,
      });
    } catch (erreur) {
      await this.oublier(mediaId);
      throw erreur;
    }
    if (nouveau) return this.cree(requeteId, nouveau);
    await this.oublier(mediaId);
    return this.dejaLa(requeteId);
  }

  private cree(
    requeteId: string,
    resultat: ResultatEnregistre,
  ): Enregistrement {
    this.journal.log(
      `résultat ${resultat.resultatId} enregistré pour la demande ${requeteId}`,
    );
    return { cree: true, resultat };
  }

  /** Une demande identique a inséré son résultat entre notre lecture et notre insertion. */
  private async dejaLa(requeteId: string): Promise<Enregistrement> {
    const existant = await this.depot.trouverParRequete(requeteId);
    if (!existant)
      throw new Error(`résultat de ${requeteId} introuvable après un doublon`);
    return { cree: false, resultat: existant };
  }

  private async oublier(mediaId: string): Promise<void> {
    await this.audios
      .supprimer(mediaId)
      .catch((erreur: unknown) =>
        this.journal.warn(
          `audio ${mediaId} orphelin, non supprimé : ${erreur instanceof Error ? erreur.message : 'erreur'}`,
        ),
      );
  }
}

/** En-tête d'un fichier WAV : « RIFF », 4 octets de taille, puis « WAVE ». */
function estWav(octets: Buffer): boolean {
  return (
    octets.length >= 12 &&
    octets.toString('ascii', 0, 4) === 'RIFF' &&
    octets.toString('ascii', 8, 12) === 'WAVE'
  );
}
