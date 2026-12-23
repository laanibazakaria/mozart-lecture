import {
  Catch,
  HttpException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { cheminDe } from './contexte-requete.js';

const TITRES: Record<number, string> = {
  400: 'Requête invalide',
  404: 'Ressource introuvable',
  500: 'Erreur interne',
  503: 'Service indisponible',
};

const DETAILS: Record<number, string> = {
  400: 'La requête est mal formée.',
  404: 'Aucune ressource à cette adresse.',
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

    if (statut === 500) {
      this.journal.error(
        'Erreur inattendue',
        erreur instanceof Error ? erreur.stack : undefined,
      );
    }
    // Réponse déjà commencée : la couper, plutôt que d'y mêler un Problem Details.
    if (reponse.headersSent) {
      reponse.destroy();
      return;
    }

    const titre = TITRES[statut] ?? 'Erreur';
    reponse
      .status(statut)
      .type('application/problem+json')
      .send(
        JSON.stringify({
          type: 'about:blank',
          title: titre,
          status: statut,
          detail: DETAILS[statut] ?? `${titre}.`,
          instance: cheminDe(requete),
        }),
      );
  }
}

function statutDe(erreur: unknown): number {
  if (erreur instanceof HttpException) return erreur.getStatus();
  // Erreurs d'Express, comme une adresse mal encodée : elles portent leur statut 4xx.
  if (erreur instanceof Error && 'status' in erreur) {
    const { status } = erreur;
    if (typeof status === 'number' && status >= 400 && status < 500) {
      return status;
    }
  }
  return 500;
}
