// Calculs d'affichage de la fiche et du lecteur : durée de lecture, nombres, numéro de
// chapitre lu dans l'adresse. Module pur, testé par node --test (tests/livre.test.mjs).

/**
 * Hypothèse de la durée de lecture : 200 mots par minute. C'est une vitesse prudente pour un
 * texte littéraire lu avec attention (un adulte lit couramment de 200 à 250 mots par minute
 * un texte suivi). Voir la section 12 de docs/direction-artistique.md.
 */
export const MOTS_PAR_MINUTE = 200;

const ESPACE_INSECABLE = "\u00A0";
const nombres = new Intl.NumberFormat("fr-FR");

/** Minutes de lecture, arrondies à la minute supérieure ; 0 pour un texte vide. */
export function minutesDeLecture(nbMots: number): number {
  if (!Number.isFinite(nbMots) || nbMots <= 0) return 0;
  return Math.ceil(nbMots / MOTS_PAR_MINUTE);
}

/**
 * Durée de lecture lisible : « moins d’une minute », « 4 min », « 1 h », « 2 h 05 ».
 * null pour un texte vide, qui n'a pas de durée.
 */
export function dureeLecture(nbMots: number): string | null {
  if (Number.isFinite(nbMots) && nbMots > 0 && nbMots < MOTS_PAR_MINUTE) return "moins d’une minute";
  return dureeCourte(nbMots);
}

/**
 * Forme courte, pour une colonne (table des matières) : « 1 min » au moins, « 4 min »,
 * « 2 h 05 ». null pour un texte vide.
 */
export function dureeCourte(nbMots: number): string | null {
  const minutes = minutesDeLecture(nbMots);
  if (minutes === 0) return null;
  if (minutes < 60) return `${minutes}${ESPACE_INSECABLE}min`;
  const heures = Math.floor(minutes / 60);
  const reste = minutes % 60;
  return reste === 0
    ? `${heures}${ESPACE_INSECABLE}h`
    : `${heures}${ESPACE_INSECABLE}h${ESPACE_INSECABLE}${String(reste).padStart(2, "0")}`;
}

/** « 1 mot », « 1 830 mots » : séparateur de milliers français (espace fine insécable). */
export function formaterMots(nbMots: number): string {
  return `${nombres.format(nbMots)}${ESPACE_INSECABLE}${nbMots <= 1 ? "mot" : "mots"}`;
}

/**
 * Numéro de chapitre lu dans l'adresse : un entier de 1 à 999 999 écrit sans zéro initial.
 * « abc », « 0 », « -1 », « 01 », « 1.5 » ou « 1e3 » donnent null (page introuvable).
 */
export function lireNumero(texte: string): number | null {
  return /^[1-9]\d{0,5}$/.test(texte) ? Number(texte) : null;
}
