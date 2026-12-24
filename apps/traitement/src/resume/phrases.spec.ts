import { decouperEnPhrases, PHRASE_MAX } from './phrases.js';

describe('decouperEnPhrases', () => {
  // Les phrases attendues, séparées par « | » ; le texte est le même, sans les barres.
  it.each([
    ['trois phrases', 'Il part.|Elle reste !|Pourquoi ?'],
    ['fin sans ponctuation', 'Il part.|Elle reste'],
    ['une seule phrase', 'Le train quitte la gare.'],
    ['« M. »', 'M. Dupont salue Mme. Roux et le Dr. Petit.|Il sort.'],
    ['initiales', 'Le livre de J.-J. Rousseau et de V. Hugo.|Il est lu.'],
    ['titres anglais', 'Mr. Smith met Mrs. Jones.|They talked.'],
    ['« etc. » au milieu', 'Des pommes, des poires, etc. et du pain.|Il paie.'],
    ['« etc. » à la fin', 'Des pommes, des poires, etc.|Il paie.'],
    ['points de suspension, même phrase', 'Il hésita… puis sortit.|Fin.'],
    ['points de suspension, deux phrases', 'Il hésita...|Puis il sortit…|Fin.'],
    ['« ?! » et « !!! »', 'Quoi ?!|Non !!!|Si.'],
    ['nombres et adresses', 'Pi vaut 3.14 sur exemple.org.|Voir p. 12.'],
    ['« art. » hors d’un numéro', 'Il aime l’art.|Elle aussi.'],
    ['incise', '« Viens ! » dit-il.|Elle vint.'],
    ['citation de deux phrases', '« Viens. Il est tard. »|Elle vint.'],
    ['guillemets anglais', '“Come. It is late.”|She came.'],
    ['guillemet jamais fermé', '« Viens.|Il est tard.|Elle vint.'],
    ['tirets de dialogue', '— Tu viens ?|— Non.|— Dommage…'],
    ['parenthèse', 'Il part (enfin !).|Elle reste.'],
    ['majuscule accentuée', 'Il part.|Émue, elle reste.'],
  ])('%s', (_, attendu) => {
    const phrases = attendu.split('|');
    expect(decouperEnPhrases(phrases.join(' '))).toEqual(phrases);
  });

  it('sépare à une ligne vide, pas à un retour à la ligne', () => {
    expect(
      decouperEnPhrases('I\n\nLe train\nquitte   la gare.\r\n \r\nIl part'),
    ).toEqual(['I', 'Le train quitte la gare.', 'Il part']);
  });

  it('écarte les séparateurs, sauf s’il n’y a rien d’autre', () => {
    expect(decouperEnPhrases('Il part.\n\n* * *\n\nElle reste.')).toEqual([
      'Il part.',
      'Elle reste.',
    ]);
    expect(decouperEnPhrases('…')).toEqual(['…']);
  });

  it('ne trouve rien dans un texte vide', () => {
    expect(decouperEnPhrases(' \n ')).toEqual([]);
  });

  it('découpe une citation trop longue comme le reste', () => {
    const longue = `« ${'Il marche encore. '.repeat(30)}»`;
    expect(decouperEnPhrases(longue).length).toBeGreaterThan(25);
  });

  it('coupe un long texte sans ponctuation, sans perdre un mot', () => {
    const texte = 'le train roule '.repeat(1000).trim();
    const phrases = decouperEnPhrases(texte);
    expect(phrases.length).toBe(8);
    expect(phrases.every((p) => p.length <= PHRASE_MAX)).toBe(true);
    expect(phrases.join(' ')).toBe(texte);
  });

  it('coupe un très long texte sans aucune espace, sans rien perdre', () => {
    const texte = 'é'.repeat(5000);
    const phrases = decouperEnPhrases(texte);
    expect(phrases.map((p) => p.length)).toEqual([2000, 2000, 1000]);
    expect(phrases.join('')).toBe(texte);
  });
});
