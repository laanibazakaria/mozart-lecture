// Mise en page du texte d'un chapitre, pour le lecteur (/livres/{id}/lire/{numero}).
// Module pur, sans import : testé directement par Node (tests/lecture.test.mjs).
// Voir la section 12 de docs/direction-artistique.md.

/** Un chapitre de la table, réduit à ce que la navigation affiche. */
export interface ChapitreRepere {
  numero: number;
  titre: string;
}

/**
 * Paragraphes d'un texte importé : une ligne vide (ou faite de blancs) sépare deux
 * paragraphes ; un simple retour à la ligne, coupure de l'édition d'origine, devient une
 * espace. Les fins de ligne Windows et Mac sont acceptées ; les suites d'espaces et de
 * tabulations sont réduites à une espace ; les espaces insécables sont gardées.
 */
export function paragraphes(texte: string): string[] {
  return texte
    .replace(/\r\n?/g, "\n")
    .split(/\n[ \t]*\n/)
    .map((bloc) =>
      bloc
        .replace(/[ \t]*\n[ \t]*/g, " ")
        .replace(/[ \t]+/g, " ")
        .trim(),
    )
    .filter((bloc) => bloc.length > 0);
}

/**
 * Longueur minimale d'un premier paragraphe pour recevoir une lettrine : une lettrine de
 * deux lignes sur un paragraphe d'une seule ligne (« — Oui. ») laisserait un trou.
 */
export const LONGUEUR_MIN_LETTRINE = 160;

/**
 * Le premier paragraphe reçoit-il une lettrine ? Seulement s'il commence par une lettre
 * (pas par un tiret de dialogue, un guillemet ou un chiffre) et s'il est assez long.
 */
export function aLettrine(paragraphe: string | undefined): boolean {
  if (!paragraphe || paragraphe.length < LONGUEUR_MIN_LETTRINE) return false;
  return /^\p{L}/u.test(paragraphe);
}

export interface Voisins<T extends ChapitreRepere> {
  /** Position du chapitre dans la table, à partir de 1. */
  rang: number;
  total: number;
  courant: T;
  precedent: T | null;
  suivant: T | null;
}

/**
 * Le chapitre demandé et ses voisins dans la table (triée par numéro). null si le numéro
 * n'y figure pas : la page répond alors 404. Les numéros ne sont pas supposés contigus.
 */
export function voisins<T extends ChapitreRepere>(chapitres: readonly T[], numero: number): Voisins<T> | null {
  const i = chapitres.findIndex((c) => c.numero === numero);
  if (i === -1) return null;
  return {
    rang: i + 1,
    total: chapitres.length,
    courant: chapitres[i],
    precedent: i > 0 ? chapitres[i - 1] : null,
    suivant: i < chapitres.length - 1 ? chapitres[i + 1] : null,
  };
}

/** Adresse de lecture d'un chapitre. */
export function adresseChapitre(livreId: string, numero: number): string {
  return `/livres/${livreId}/lire/${numero}`;
}

/** Adresse de la connexion (F3), qui ramène au chapitre une fois connecté. */
export function adresseConnexion(suivant: string): string {
  return `/connexion?${new URLSearchParams({ suivant }).toString()}`;
}
