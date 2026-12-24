// Recopié de docs/contrats/api.md, section « Ressources ».

export const STATUTS_LIVRE = ['brouillon', 'disponible'] as const;
export type StatutLivre = (typeof STATUTS_LIVRE)[number];

/** Livre tel que l'API le renvoie. */
export interface LivrePublic {
  id: string;
  titre: string;
  auteur: string;
  annee: number | null;
  langue: string;
  resume: string | null;
  statut: StatutLivre;
  nbChapitres: number;
  nbMots: number;
  creeLe: Date;
  majLe: Date;
}

export interface Page<T> {
  elements: T[];
  total: number;
  page: number;
  taille: number;
}
