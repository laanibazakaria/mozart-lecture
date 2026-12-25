// Recopié de docs/contrats/evenements.md (requete.soumise) et docs/contrats/api.md (routes
// internes de contenu), version 1.

export const TYPES_REQUETE = ['RESUME', 'AUDIO'] as const;
export type TypeRequete = (typeof TYPES_REQUETE)[number];

/** Une demande à traiter : ce que traitement retient de requete.soumise. */
export interface Demande {
  requeteId: string;
  livreId: string;
  chapitre: number;
  type: TypeRequete;
}

/** Réponse 200 ou 201 des routes POST /internal/resultats… */
export interface ResultatEnregistre {
  resultatId: string;
  /** Pour un audio seulement. */
  mediaId?: string;
}
