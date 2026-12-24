import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { Probleme } from './probleme.js';
import { estUuid } from './uuid.js';

type Role = 'etudiant' | 'enseignant';

/** Rôle exigé par une route ; à employer avec RolesGuard. */
export const RoleExige = Reflector.createDecorator<Role>();

/**
 * Lit l'identité que la passerelle a vérifiée et posée dans x-utilisateur-id et
 * x-utilisateur-role : 401 si elle manque, 403 si le rôle ne convient pas. Un garde passe
 * avant la validation du corps.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflecteur: Reflector) {}

  canActivate(contexte: ExecutionContext): boolean {
    const exige = this.reflecteur.get(RoleExige, contexte.getHandler());
    if (exige === undefined) return true;

    const requete = contexte.switchToHttp().getRequest<Request>();
    if (!estUuid(requete.get('x-utilisateur-id'))) {
      throw new Probleme(401, 'Connectez-vous pour accéder à cette ressource.');
    }
    if (requete.get('x-utilisateur-role') !== exige) {
      throw new Probleme(403, 'Votre compte ne permet pas cette action.');
    }
    return true;
  }
}
