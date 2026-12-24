// Recopié de docs/contrats/api.md, section « Ressources ».

export const STATUTS_LIVRE = ['brouillon', 'disponible'] as const;
export type StatutLivre = (typeof STATUTS_LIVRE)[number];
