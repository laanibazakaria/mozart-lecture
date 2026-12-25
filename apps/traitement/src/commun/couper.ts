const BLANC = /\s/;
/** Caractères lus au-delà de la limite, pour reconnaître un emoji composé entier. */
const MARGE = 64;
const caracteres = new Intl.Segmenter('fr', { granularity: 'grapheme' });

/**
 * Le plus long début de « texte » qui tient dans « max », sans couper un mot. Un mot plus long
 * que « max » à lui seul est coupé entre deux caractères, jamais dans une lettre accentuée ni
 * dans un emoji. « max » compte les unités de String.length : une lettre accentuée ou un
 * emoji peuvent en prendre plusieurs, donc le résultat ne dépasse la limite dans aucun compte.
 */
export function couper(texte: string, max: number): string {
  if (texte.length <= max) return texte;
  let fin = max;
  while (fin > 0 && !BLANC.test(texte[fin])) fin -= 1;
  const debut = texte.slice(0, fin).trimEnd();
  return debut === '' ? couperMot(texte, max) : debut;
}

function couperMot(texte: string, max: number): string {
  const lu = caracteres.segment(texte.slice(0, max + MARGE)).containing(max);
  return texte.slice(0, lu?.index ?? 0);
}
