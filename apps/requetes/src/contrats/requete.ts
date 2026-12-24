// Recopié de docs/contrats/api.md (ressource Requete) et docs/contrats/evenements.md
// (enveloppe, requete.soumise et requete.statut, version 1).

export const TOPIC_REQUETES_SOUMISES = 'mozart.requetes.soumises';
export const TOPIC_REQUETES_STATUTS = 'mozart.requetes.statuts';

export const TYPES_REQUETE = ['RESUME', 'AUDIO'] as const;
export type TypeRequete = (typeof TYPES_REQUETE)[number];

export const STATUTS_REQUETE = [
  'en_attente',
  'en_cours',
  'termine',
  'echec',
] as const;
export type StatutRequete = (typeof STATUTS_REQUETE)[number];

/** Une demande, telle que l'API la renvoie. */
export interface RequetePublique {
  id: string;
  livreId: string;
  chapitre: number;
  type: TypeRequete;
  statut: StatutRequete;
  resultatId: string | null;
  erreur: string | null;
  creeLe: string;
  majLe: string;
}

/** Enveloppe commune à tous les messages Kafka de MOZART. */
export interface Enveloppe<T> {
  id: string;
  type: string;
  version: 1;
  source: string;
  time: string;
  correlationId: string;
  data: T;
}

/** data de requete.soumise. */
export interface RequeteSoumise {
  requeteId: string;
  utilisateurId: string;
  livreId: string;
  chapitre: number;
  type: TypeRequete;
}
