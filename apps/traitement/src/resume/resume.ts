import { motsUtiles } from './mots-vides.js';
import { decouperEnPhrases } from './phrases.js';

/** En dessous de ce nombre de mots utiles, une phrase est notée comme si elle en avait cinq. */
const MOTS_MIN = 5;

/**
 * Note chaque phrase : la fréquence moyenne, dans le chapitre, de ses mots utiles.
 * - Une moyenne, et non une somme : une phrase longue ne gagne pas par sa seule longueur.
 * - Divisée par cinq mots au moins : « Marie ! » ne gagne pas parce que « Marie » revient
 *   souvent.
 */
export function noterPhrases(phrases: string[]): number[] {
  const motsParPhrase = phrases.map(motsUtiles);
  const frequences = new Map<string, number>();
  for (const mots of motsParPhrase) {
    for (const mot of mots) {
      frequences.set(mot, (frequences.get(mot) ?? 0) + 1);
    }
  }
  return motsParPhrase.map((mots) => {
    const somme = mots.reduce((s, mot) => s + (frequences.get(mot) ?? 0), 0);
    return somme / Math.max(mots.length, MOTS_MIN);
  });
}

/**
 * Indices, dans l'ordre du texte, des phrases gardées : un tiers, arrondi au plus proche, une
 * au moins. À note égale, la première du texte passe devant : le choix est toujours le même.
 */
export function choisirPhrases(notes: number[]): number[] {
  const nombre = Math.max(1, Math.round(notes.length / 3));
  return notes
    .map((note, indice) => ({ note, indice }))
    .toSorted((a, b) => b.note - a.note || a.indice - b.indice)
    .slice(0, nombre)
    .map(({ indice }) => indice)
    .toSorted((a, b) => a - b);
}

/**
 * Résumé extractif (docs/PRD.md, règles de traitement) : les phrases aux mots les plus
 * fréquents, telles quelles et dans l'ordre du texte. Vide si le texte est vide.
 */
export function resumer(texte: string): string {
  const phrases = decouperEnPhrases(texte);
  return choisirPhrases(noterPhrases(phrases))
    .map((indice) => phrases[indice])
    .join(' ');
}
