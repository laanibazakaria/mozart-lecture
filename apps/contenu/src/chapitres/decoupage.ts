/** Chapitre issu du découpage d'un texte importé. */
export interface ChapitreDecoupe {
  numero: number;
  titre: string;
  texte: string;
  nbMots: number;
}

const MARQUE = '## ';
const TITRE_INTEGRAL = 'Texte intégral';

/** Règle du contrat : suites de caractères séparées par des blancs. */
export const compterMots = (texte: string): number =>
  texte.split(/\s+/).filter(Boolean).length;

/**
 * Découpe un texte en chapitres, comme le dit docs/contrats/api.md :
 * - chaque ligne qui commence par « ## » ouvre un chapitre et en donne le titre ;
 * - le texte placé avant la première de ces lignes (page de titre) est ignoré ;
 * - sans aucune ligne « ## », le texte entier forme le chapitre 1, « Texte intégral » ;
 * - le texte d'un chapitre est rogné.
 * Une marque d'ordre d'octets (BOM) en tête est retirée. Un titre vide devient
 * « Chapitre n », comme dans la passerelle simulée.
 */
export function decouper(source: string): ChapitreDecoupe[] {
  const lignes = source.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/);
  const morceaux: { titre: string; lignes: string[] }[] = [];

  for (const ligne of lignes) {
    if (ligne.startsWith(MARQUE)) {
      morceaux.push({ titre: ligne.slice(MARQUE.length).trim(), lignes: [] });
    } else {
      morceaux.at(-1)?.lignes.push(ligne);
    }
  }
  if (morceaux.length === 0) morceaux.push({ titre: TITRE_INTEGRAL, lignes });

  return morceaux.map((morceau, i) => {
    const texte = morceau.lignes.join('\n').trim();
    return {
      numero: i + 1,
      titre: morceau.titre || `Chapitre ${i + 1}`,
      texte,
      nbMots: compterMots(texte),
    };
  });
}
