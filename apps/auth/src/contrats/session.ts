// Types de docs/contrats/api.md, section « Ressources ».
import type { UtilisateurPublic } from './utilisateur.js';

/** Ressource Session, réponse de la connexion. */
export interface Session {
  jeton: string;
  /** Durée de vie du jeton, en secondes. */
  expireDans: number;
  utilisateur: UtilisateurPublic;
}
