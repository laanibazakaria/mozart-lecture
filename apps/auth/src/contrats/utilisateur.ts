// Types de docs/contrats/api.md, section « Ressources ».

export type Role = 'etudiant' | 'enseignant';

/** Ressource Utilisateur : tout ce que l'API montre d'un compte. */
export interface UtilisateurPublic {
  id: string;
  email: string;
  nom: string;
  role: Role;
}
