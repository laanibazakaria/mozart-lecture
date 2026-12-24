import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { entetesSuivi } from '../commun/contexte-requete.js';
import { messageDe } from '../commun/message-erreur.js';
import type { Configuration } from '../config.js';
import type { Demande, ResultatEnregistre } from '../contrats/traitement.js';
import {
  ErreurDefinitive,
  MESSAGES,
  PannePassagere,
} from '../traitement/erreurs.js';

export interface DelaisContenu {
  /** Lecture d'un chapitre, enregistrement d'un résumé. */
  appelMs: number;
  /** Envoi d'un audio : plusieurs mégaoctets, copiés dans la base avant la réponse. */
  audioMs: number;
}

export const DELAIS_CONTENU = Symbol('DELAIS_CONTENU');
export const DELAIS_PAR_DEFAUT: DelaisContenu = {
  appelMs: 3000,
  audioMs: 10_000,
};

interface OptionsAppel {
  method?: 'POST';
  headers?: Record<string, string>;
  body?: string | FormData;
}

/** Identifiant MongoDB, en minuscules : requetes refuse toute autre forme. */
const ID_MONGO = /^[0-9a-f]{24}$/;

/**
 * Les trois routes internes de contenu, un essai par appel. Réseau, délai dépassé ou 5xx :
 * PannePassagere. Toute autre réponse inattendue : ErreurDefinitive.
 */
@Injectable()
export class ClientContenu {
  private readonly base: string;

  constructor(
    config: ConfigService<Configuration, true>,
    @Inject(DELAIS_CONTENU) private readonly delais: DelaisContenu,
  ) {
    this.base = `${config.get('CONTENU_URL', { infer: true })}/internal`;
  }

  /** Le texte du chapitre ; il peut être vide. */
  async lireChapitre({ livreId, chapitre }: Demande): Promise<string> {
    const quoi = `lecture du chapitre ${chapitre} du livre ${livreId}`;
    const { statut, corps } = await this.appeler(
      quoi,
      `/livres/${encodeURIComponent(livreId)}/chapitres/${chapitre}`,
      this.delais.appelMs,
    );
    if (statut === 404) {
      throw new ErreurDefinitive(
        MESSAGES.chapitreIntrouvable,
        `${quoi} : contenu répond 404`,
      );
    }
    exigerSucces(quoi, statut);
    const { texte } = lireObjet(quoi, corps);
    if (typeof texte !== 'string') throw reponseInvalide(quoi);
    return texte;
  }

  async enregistrerResume(
    demande: Demande,
    texte: string,
  ): Promise<ResultatEnregistre> {
    const { requeteId, livreId, chapitre } = demande;
    return this.enregistrer(demande, '/resultats', this.delais.appelMs, {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        requeteId,
        livreId,
        chapitre,
        type: 'RESUME',
        texte,
      }),
    });
  }

  async enregistrerAudio(
    demande: Demande,
    wav: Uint8Array<ArrayBuffer>,
  ): Promise<ResultatEnregistre> {
    const formulaire = new FormData();
    formulaire.set('requeteId', demande.requeteId);
    formulaire.set('livreId', demande.livreId);
    formulaire.set('chapitre', String(demande.chapitre));
    formulaire.set('type', 'AUDIO');
    formulaire.set(
      'fichier',
      new Blob([wav], { type: 'audio/wav' }),
      `${demande.requeteId}.wav`,
    );
    return this.enregistrer(demande, '/resultats/audio', this.delais.audioMs, {
      body: formulaire,
    });
  }

  /**
   * 201 : résultat créé ; 200 : la demande en avait déjà un, renvoyé tel quel. Les deux sont
   * un succès : c'est ce qui permet de refaire l'appel sans risque.
   */
  private async enregistrer(
    { requeteId, type }: Demande,
    chemin: string,
    delaiMs: number,
    options: OptionsAppel,
  ): Promise<ResultatEnregistre> {
    const quoi = `enregistrement du résultat de la demande ${requeteId}`;
    const { statut, corps } = await this.appeler(quoi, chemin, delaiMs, {
      method: 'POST',
      ...options,
    });
    exigerSucces(quoi, statut);
    const { resultatId, mediaId } = lireObjet(quoi, corps);
    if (!estIdMongo(resultatId)) throw reponseInvalide(quoi);
    if (type === 'RESUME') return { resultatId };
    if (!estIdMongo(mediaId)) throw reponseInvalide(quoi);
    return { resultatId, mediaId };
  }

  /** Le délai couvre l'appel entier, lecture du corps comprise. */
  private async appeler(
    quoi: string,
    chemin: string,
    delaiMs: number,
    options: OptionsAppel = {},
  ): Promise<{ statut: number; corps: string }> {
    let statut: number;
    let corps: string;
    try {
      const reponse = await fetch(this.base + chemin, {
        ...options,
        headers: { ...entetesSuivi(), ...options.headers },
        redirect: 'error',
        signal: AbortSignal.timeout(delaiMs),
      });
      statut = reponse.status;
      corps = await reponse.text();
    } catch (erreur) {
      const cause =
        (erreur as { name?: unknown }).name === 'TimeoutError'
          ? `pas de réponse en ${delaiMs} ms`
          : messageDe(erreur);
      throw new PannePassagere(`${quoi} : ${cause}`, { cause: erreur });
    }
    if (statut >= 500) {
      throw new PannePassagere(`${quoi} : contenu répond ${statut}`);
    }
    return { statut, corps };
  }
}

/** 4xx : contenu refuse la demande, il la refuserait encore. */
function exigerSucces(quoi: string, statut: number): void {
  if (statut === 200 || statut === 201) return;
  throw new ErreurDefinitive(
    MESSAGES.interne,
    `${quoi} : contenu répond ${statut}`,
  );
}

function lireObjet(quoi: string, corps: string): Record<string, unknown> {
  try {
    const lu: unknown = JSON.parse(corps);
    if (typeof lu === 'object' && lu !== null) {
      return lu as Record<string, unknown>;
    }
  } catch {
    // Le corps n'est pas cité : il peut contenir le texte du livre.
  }
  throw reponseInvalide(quoi);
}

const reponseInvalide = (quoi: string): ErreurDefinitive =>
  new ErreurDefinitive(
    MESSAGES.interne,
    `${quoi} : réponse de contenu hors contrat`,
  );

const estIdMongo = (valeur: unknown): valeur is string =>
  typeof valeur === 'string' && ID_MONGO.test(valeur);
