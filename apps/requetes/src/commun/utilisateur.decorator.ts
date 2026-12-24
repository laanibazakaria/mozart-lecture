import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { Probleme } from './probleme.js';
import { estUuid } from './uuid.js';

/**
 * Identifiant de l'utilisateur, que la passerelle a vérifié et posé dans x-utilisateur-id
 * (elle supprime cet en-tête s'il vient du client). Sans lui : 401.
 */
export const UtilisateurId = createParamDecorator(
  (_: unknown, contexte: ExecutionContext): string => {
    const id = contexte
      .switchToHttp()
      .getRequest<Request>()
      .get('x-utilisateur-id');
    if (!estUuid(id)) {
      throw new Probleme(401, 'Connectez-vous pour accéder à cette ressource.');
    }
    return id.toLowerCase();
  },
);
