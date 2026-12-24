import {
  Catch,
  HttpException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { cheminDe } from './contexte-requete.js';
import { estPanneBase } from './panne-base.js';
import { Probleme } from './probleme.js';

const TITRES: Record<number, string> = {
  400: 'Requête invalide',
  401: 'Authentification requise',
  403: 'Accès refusé',
  404: 'Ressource introuvable',
  409: 'Conflit',
  413: 'Contenu trop volumineux',
  415: 'Type de contenu non pris en charge',
  416: 'Plage non satisfiable',
  500: 'Erreur interne',
  503: 'Service indisponible',
};

// Erreurs levées par Express, son lecteur de JSON ou multer : leur message, en anglais,
// n'est pas renvoyé au client.
const DETAILS: Record<number, string> = {
  400: 'La requête est mal formée (JSON ou formulaire multipart illisible).',
  404: 'Aucune ressource à cette adresse.',
  413: 'Le fichier ou le corps de la requête est trop volumineux.',
  415: 'Formulaire multipart/form-data attendu.',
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
    const statut = statutDe(erreur);

    if (statut === 503 && estPanneBase(erreur)) {
      // Panne passagère, pas un défaut du service : une ligne suffit, sans la pile.
      this.journal.warn(
        `MongoDB ne répond pas : ${erreur instanceof Error ? erreur.name : 'erreur'}`,
      );
    }
    if (statut === 500) {
      // Seulement la pile : les autres champs d'une erreur SQL contiennent ses paramètres.
      this.journal.error(
        'Erreur inattendue',
        erreur instanceof Error ? erreur.stack : undefined,
      );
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

function statutDe(erreur: unknown): number {
  if (erreur instanceof HttpException) return erreur.getStatus();
  // Erreurs d'Express et de son lecteur de corps : elles portent leur statut 4xx.
  if (erreur instanceof Error && 'status' in erreur) {
    const { status } = erreur;
    if (typeof status === 'number' && status >= 400 && status < 500) {
      return status;
    }
  }
  if (estPanneBase(erreur)) return 503;
  return 500;
}
