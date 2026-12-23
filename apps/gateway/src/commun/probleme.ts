import { HttpException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { cheminDe } from './contexte-requete.js';

const TITRES: Record<number, string> = {
  400: 'Requête invalide',
  401: 'Authentification requise',
  404: 'Ressource introuvable',
  429: 'Trop de requêtes',
  500: 'Erreur interne',
  502: 'Service injoignable',
  503: 'Service indisponible',
  504: 'Délai dépassé',
};

const DETAILS: Record<number, string> = {
  400: 'La requête est mal formée.',
  404: 'Aucune ressource à cette adresse.',
  429: 'Trop de requêtes en peu de temps. Réessayez un peu plus tard.',
  500: "Une erreur inattendue s'est produite.",
  502: 'Le service demandé est injoignable ou a coupé la connexion.',
  503: 'Une dépendance du service ne répond pas.',
  504: "Le service demandé n'a pas répondu à temps.",
};

/** Erreur destinée au client : son détail, en français, est renvoyé tel quel. */
export class Probleme extends HttpException {
  constructor(
    statut: number,
    readonly detail: string,
  ) {
    super(detail, statut);
  }
}

/** Envoie une erreur au format Problem Details (RFC 9457). */
export function repondreProbleme(
  requete: Request,
  reponse: Response,
  statut: number,
  detail?: string,
): void {
  if (reponse.writableEnded) return;
  // Réponse déjà commencée : la couper, plutôt que d'y mêler un Problem Details.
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
        detail: detail ?? DETAILS[statut] ?? `${titre}.`,
        instance: cheminDe(requete),
      }),
    );
}
