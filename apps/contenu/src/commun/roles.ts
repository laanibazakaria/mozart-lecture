import {
  Injectable,
  SetMetadata,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { Probleme } from './probleme.js';
import { UUID } from './utilisateur.decorator.js';

export type Role = 'etudiant' | 'enseignant';

const CLE_ROLES = 'roles';

/** Réserve une route aux rôles donnés ; s'emploie avec GardeRoles. */
export const Roles = (...roles: Role[]) => SetMetadata(CLE_ROLES, roles);

/**
 * Lit l'identité transmise par la passerelle (x-utilisateur-id, x-utilisateur-role) :
 * sans identité, 401 ; avec un autre rôle, 403. Une garde passe avant les intercepteurs :
 * le fichier d'un import refusé n'est donc jamais lu.
 */
@Injectable()
export class GardeRoles implements CanActivate {
  constructor(private readonly reflecteur: Reflector) {}

  canActivate(contexte: ExecutionContext): boolean {
    const roles = this.reflecteur.getAllAndOverride<Role[] | undefined>(
      CLE_ROLES,
      [contexte.getHandler(), contexte.getClass()],
    );
    if (!roles) return true;
    const requete = contexte.switchToHttp().getRequest<Request>();
    const id = requete.get('x-utilisateur-id');
    if (id === undefined || !UUID.test(id)) {
      throw new Probleme(401, 'Connectez-vous pour accéder à cette ressource.');
    }
    const role = requete.get('x-utilisateur-role') as Role | undefined;
    if (role === undefined || !roles.includes(role)) {
      throw new Probleme(403, 'Cette action est réservée aux enseignants.');
    }
    return true;
  }
}
