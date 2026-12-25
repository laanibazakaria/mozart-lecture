import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Synthese } from '../audio/synthese.js';
import { texteAudio } from '../audio/texte-audio.js';
import { messageDe } from '../commun/message-erreur.js';
import type { Configuration } from '../config.js';
import { ClientContenu } from '../contenu/client-contenu.js';
import type { Demande, ResultatEnregistre } from '../contrats/traitement.js';
import { resumer } from '../resume/resume.js';
import { ErreurDefinitive, MESSAGES, PannePassagere } from './erreurs.js';
import { avecReprises, type Attendre } from './reprises.js';

export const ATTENDRE = Symbol('ATTENDRE');

/** Issue d'une demande : le statut final à publier. */
export type Issue =
  | { statut: 'termine'; resultatId: string; mediaId: string | null }
  | { statut: 'echec'; erreur: string };

@Injectable()
export class TraitementService {
  private readonly journal = new Logger(TraitementService.name);
  private readonly delai: number;
  private readonly reprises: number;
  private readonly audioMax: number;

  constructor(
    config: ConfigService<Configuration, true>,
    private readonly contenu: ClientContenu,
    private readonly synthese: Synthese,
    @Inject(ATTENDRE) private readonly attendre: Attendre,
  ) {
    this.delai = config.get('DELAI_TRAITEMENT_MS', { infer: true });
    this.reprises = config.get('TENTATIVES_MAX', { infer: true });
    this.audioMax = config.get('AUDIO_MAX_CARACTERES', { infer: true });
  }

  /**
   * Traite une demande de bout en bout. Ne lève jamais d'erreur : tout échec devient une
   * issue « echec », avec une phrase pour l'étudiant. La cause exacte va dans le journal.
   *
   * Traiter deux fois la même demande est sans risque : contenu renvoie le résultat déjà
   * enregistré pour ce requeteId.
   */
  async traiter(demande: Demande): Promise<Issue> {
    const { requeteId, type, livreId, chapitre } = demande;
    this.journal.log(
      `Demande ${requeteId} : ${type}, livre ${livreId}, chapitre ${chapitre}`,
    );
    try {
      if (this.delai > 0) await this.attendre(this.delai);
      const { resultatId, mediaId = null } = await this.produire(demande);
      this.journal.log(
        `Demande ${requeteId} terminée : résultat ${resultatId}`,
      );
      return { statut: 'termine', resultatId, mediaId };
    } catch (erreur) {
      return { statut: 'echec', erreur: this.expliquer(requeteId, erreur) };
    }
  }

  private async produire(demande: Demande): Promise<ResultatEnregistre> {
    const texte = await this.appeler(() => this.contenu.lireChapitre(demande));
    if (texte.trim() === '') {
      throw new ErreurDefinitive(MESSAGES.chapitreVide, 'chapitre sans texte');
    }
    if (demande.type === 'RESUME') {
      const resume = resumer(texte);
      return this.appeler(() =>
        this.contenu.enregistrerResume(demande, resume),
      );
    }
    const extrait = texteAudio(texte, this.audioMax);
    const wav = await this.appeler(() => this.synthese.synthetiser(extrait));
    return this.appeler(() => this.contenu.enregistrerAudio(demande, wav));
  }

  /** Un appel à contenu ou une synthèse vocale, repris si la panne est passagère. */
  private appeler<T>(action: () => Promise<T>): Promise<T> {
    return avecReprises(action, {
      reprises: this.reprises,
      attendre: this.attendre,
      surReprise: (panne, attente, reprise) =>
        this.journal.warn(
          `${panne.message} ; reprise ${reprise} sur ${this.reprises} dans ${attente} ms`,
        ),
    });
  }

  /** Journalise la cause ; renvoie la phrase destinée à l'étudiant. */
  private expliquer(requeteId: string, erreur: unknown): string {
    const cause = `Demande ${requeteId} en échec : ${messageDe(erreur)}`;
    if (erreur instanceof ErreurDefinitive) {
      this.journal.warn(cause);
      return erreur.messageEtudiant;
    }
    if (erreur instanceof PannePassagere) {
      this.journal.error(`${cause}, après ${this.reprises} reprises`);
      return MESSAGES.indisponible;
    }
    // Un défaut du service : sa pile d'appels aide à le corriger.
    this.journal.error(
      cause,
      erreur instanceof Error ? erreur.stack : undefined,
    );
    return MESSAGES.interne;
  }
}
