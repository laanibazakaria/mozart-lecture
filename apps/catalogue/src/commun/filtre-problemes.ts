import {
  Catch,
  HttpException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { cheminDe } from './contexte-requete.js';
import { messageDe } from './message-erreur.js';
import { estPanneBase } from './panne-base.js';
import { Probleme } from './probleme.js';

const TITRES: Record<number, string> = {
  400: 'Requête invalide',
  401: 'Authentification requise',
  403: 'Accès refusé',
  404: 'Ressource introuvable',
  413: 'Contenu trop volumineux',
  415: 'Type de contenu non pris en charge',
  500: 'Erreur interne',
  503: 'Service indisponible',
};

const DETAILS: Record<number, string> = {
  400: "Le corps n'est pas un JSON valide.",
  404: 'Aucune ressource à cette adresse.',
  413: 'Le corps de la requête est trop volumineux.',
  500: "Une erreur inattendue s'est produite.",
  503: 'Une dépendance du service ne répond pas.',
};

/** Renvoie toute erreur au format Problem Details (RFC 9457), sans message interne. */
@Catch()
export class FiltreProblemes implements ExceptionFilter {
  private readonly journal = new Logger(FiltreProblemes.name);

  catch(erreur: unknown, hote: ArgumentsHost): void {
    const http = hote.switchToHttp();
    const requete = http.getRequest<Request>();
    const reponse = http.getResponse<Response>();
    // « /livres/%E0 » n'est pas décodable : aucune ressource n'a cette adresse.
    const statut = estDecodable(requete.path) ? statutDe(erreur) : 404;

    if (statut === 500) {
      // Seulement la pile : les autres champs d'une erreur SQL contiennent ses paramètres.
      this.journal.error(
        'Erreur inattendue',
        erreur instanceof Error ? erreur.stack : undefined,
      );
    } else if (statut === 503 && estPanneBase(erreur)) {
      this.journal.error(`Base indisponible : ${messageDe(erreur)}`);
    }
    if (reponse.headersSent) {
      reponse.destroy();
      return;
    }

    // RFC 9110 : un 401 indique le mode d'authentification attendu.
    if (statut === 401) reponse.setHeader('www-authenticate', 'Bearer');
    const titre = TITRES[statut] ?? 'Erreur';
    reponse
      .status(statut)
      .type('application/problem+json')
      .send(
        JSON.stringify({
          type: 'about:blank',
          title: titre,
          status: statut,
          detail:
            erreur instanceof Probleme
              ? erreur.detail
              : (DETAILS[statut] ?? `${titre}.`),
          instance: cheminDe(requete),
        }),
      );
  }
}

function estDecodable(chemin: string): boolean {
  try {
    decodeURIComponent(chemin);
    return true;
  } catch {
    return false;
  }
}

function statutDe(erreur: unknown): number {
  if (erreur instanceof HttpException) return erreur.getStatus();
  // Erreurs d'Express et de son lecteur de corps : elles portent leur statut 4xx.
  if (erreur instanceof Error && 'status' in erreur) {
    const { status } = erreur;
    if (typeof status === 'number' && status >= 400 && status < 500) {
      return status;
    }
  }
  return estPanneBase(erreur) ? 503 : 500;
}
