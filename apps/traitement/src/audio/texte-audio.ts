import { couper } from '../commun/couper.js';

/**
 * Le début du chapitre, lu par la synthèse vocale : « max » caractères au plus, sans couper
 * un mot. Vide si le chapitre n'a aucun texte.
 */
export const texteAudio = (texte: string, max: number): string =>
  couper(texte.trim(), max);
