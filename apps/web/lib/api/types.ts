// Types de l'API publique de MOZART, recopiés de docs/contrats/api.md (version 1).
// Le contrat fait foi : toute différence se corrige ici, jamais dans le contrat.

export type Role = "etudiant" | "enseignant";

export interface Utilisateur {
  id: string;
  email: string;
  nom: string;
  role: Role;
}

export interface Session {
  jeton: string;
  expireDans: number;
  utilisateur: Utilisateur;
}

export type StatutLivre = "brouillon" | "disponible";

export interface Livre {
  id: string;
  titre: string;
  auteur: string;
  annee: number | null;
  /** Code ISO 639-1 : « fr », « en »… */
  langue: string;
  resume: string | null;
  statut: StatutLivre;
  nbChapitres: number;
  nbMots: number;
  /** Date ISO 8601 en UTC. */
  creeLe: string;
  majLe: string;
}

/** Corps de POST /api/v1/livres (F5) : `annee` et `resume` sont facultatifs. */
export interface CorpsLivre {
  titre: string;
  auteur: string;
  annee?: number;
  /** Code ISO 639-1 : « fr », « en »… */
  langue: string;
  resume?: string;
}

export interface Page<T> {
  elements: T[];
  total: number;
  page: number;
  taille: number;
}

export interface Import {
  livreId: string;
  nbChapitres: number;
  nbMots: number;
}

export interface Chapitre {
  numero: number;
  titre: string;
  nbMots: number;
}

export interface ChapitreTexte extends Chapitre {
  livreId: string;
  texte: string;
}

export type TypeRequete = "RESUME" | "AUDIO";
export type StatutRequete = "en_attente" | "en_cours" | "termine" | "echec";

/** Corps de POST /api/v1/requetes. */
export interface CorpsRequete {
  livreId: string;
  /** Entier >= 1. */
  chapitre: number;
  type: TypeRequete;
}

export interface Requete {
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

export interface Resultat {
  id: string;
  requeteId: string;
  livreId: string;
  chapitre: number;
  type: TypeRequete;
  /** Présent pour un résumé. */
  texte?: string;
  /** Présent pour un audio. */
  mediaId?: string;
  creeLe: string;
}

/** Erreur au format Problem Details (RFC 9457). Tous les champs sont facultatifs. */
export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
}

/** Critères de GET /api/v1/livres. */
export interface CriteresLivres {
  q?: string | null;
  langue?: string | null;
  page?: number;
  taille?: number;
}
