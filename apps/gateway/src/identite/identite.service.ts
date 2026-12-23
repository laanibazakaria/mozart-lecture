import { Injectable } from '@nestjs/common';
import type { Request } from 'express';

/** Utilisateur connecté, tiré de son jeton vérifié. */
export interface Identite {
  id: string;
  role: string;
}

/**
 * Identité de l'utilisateur d'une requête. Provisoire, jusqu'à la vérification des jetons
 * (jalon B2, étape 3) : personne n'est reconnu, donc toute route réservée répond 401.
 */
@Injectable()
export class IdentiteService {
  identifier(_requete: Request): Promise<Identite | null> {
    return Promise.resolve(null);
  }
}
