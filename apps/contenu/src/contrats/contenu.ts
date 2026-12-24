// Types recopiés de docs/contrats/api.md et docs/contrats/evenements.md (version 1).

export type TypeRequete = 'RESUME' | 'AUDIO';

/** Réponse 202 de PUT /api/v1/livres/{id}/contenu. */
export interface Import {
  livreId: string;
  nbChapitres: number;
  nbMots: number;
}

/** Élément de GET /api/v1/livres/{id}/chapitres. */
export interface Chapitre {
  numero: number;
  titre: string;
  nbMots: number;
}

/** GET /api/v1/livres/{id}/chapitres/{numero} et sa route interne. */
export interface ChapitreTexte extends Chapitre {
  livreId: string;
  texte: string;
}

/** GET /api/v1/resultats/{resultatId}. */
export interface Resultat {
  id: string;
  requeteId: string;
  livreId: string;
  chapitre: number;
  type: TypeRequete;
  texte?: string;
  mediaId?: string;
  creeLe: string;
}

/** Réponse 200 ou 201 des routes POST /internal/resultats… */
export interface ResultatEnregistre {
  resultatId: string;
  mediaId?: string;
}

/** Enveloppe commune des messages Kafka. */
export interface Enveloppe<T> {
  id: string;
  type: string;
  version: 1;
  source: 'contenu';
  time: string;
  correlationId: string;
  data: T;
}

export const TOPIC_CONTENU_IMPORTE = 'mozart.contenu.importe';

/** Données de l'événement contenu.importe. */
export type ContenuImporte = Import;
