import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { Probleme } from './probleme.js';

export const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/**
 * Identifiant de l'utilisateur connecté, lu dans x-utilisateur-id. La passerelle a vérifié
 * le jeton et posé cet en-tête ; absent ou mal formé, la réponse est 401.
 */
export const Utilisateur = createParamDecorator(
  (_: unknown, contexte: ExecutionContext): string => {
    const id = contexte
      .switchToHttp()
      .getRequest<Request>()
      .get('x-utilisateur-id');
    if (id === undefined || !UUID.test(id)) {
      throw new Probleme(401, 'Connectez-vous pour accéder à cette ressource.');
    }
    return id;
  },
);
