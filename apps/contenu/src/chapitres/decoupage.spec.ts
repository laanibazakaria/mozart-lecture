import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { compterMots, decouper } from './decoupage.js';

describe('compterMots', () => {
  it('compte les suites séparées par des blancs', () => {
    expect(compterMots('  Il était   une\tfois,\n\nun roi. ')).toBe(6);
  });

  it('donne 0 pour un texte vide ou blanc', () => {
    expect(compterMots('')).toBe(0);
    expect(compterMots(' \n\t ')).toBe(0);
  });
});

describe('decouper', () => {
  it('ouvre un chapitre à chaque ligne « ## » et ignore la page de titre', () => {
    const texte = [
      'Le Grand Livre',
      'par Personne',
      '',
      '## Le départ',
      'Un deux trois.',
      '',
      '## Le retour',
      '',
      'Quatre cinq.',
      '',
    ].join('\n');
    expect(decouper(texte)).toEqual([
      { numero: 1, titre: 'Le départ', texte: 'Un deux trois.', nbMots: 3 },
      { numero: 2, titre: 'Le retour', texte: 'Quatre cinq.', nbMots: 2 },
    ]);
  });

  it('sans ligne « ## », fait du texte entier le chapitre 1, « Texte intégral »', () => {
    expect(decouper('\n  Tout le texte ici.  \n')).toEqual([
      {
        numero: 1,
        titre: 'Texte intégral',
        texte: 'Tout le texte ici.',
        nbMots: 4,
      },
    ]);
  });

  it('garde les sauts de ligne intérieurs et rogne seulement les bords', () => {
    const [chapitre] = decouper('## Un\n\n  a\n\n b  \n\n');
    expect(chapitre.texte).toBe('a\n\n b');
  });

  it('accepte les fins de ligne Windows et retire le BOM', () => {
    const [premier, second] = decouper(
      '\uFEFF## A\r\nun\r\n## B\r\ndeux trois\r\n',
    );
    expect(premier).toMatchObject({ titre: 'A', texte: 'un', nbMots: 1 });
    expect(second).toMatchObject({ titre: 'B', texte: 'deux trois' });
  });

  it('exige une espace après « ## » et une marque en début de ligne', () => {
    const chapitres = decouper(
      '##Pas un titre\n ## pas non plus\n### non\nfin',
    );
    expect(chapitres).toHaveLength(1);
    expect(chapitres[0].titre).toBe('Texte intégral');
  });

  it('rogne le titre et nomme « Chapitre n » un titre vide', () => {
    const chapitres = decouper('## Un  \nx\n##   \ny');
    expect(chapitres.map((c) => c.titre)).toEqual(['Un', 'Chapitre 2']);
  });

  it('garde un chapitre sans texte, avec 0 mot', () => {
    expect(decouper('## Vide\n## Plein\nmot')[0]).toMatchObject({
      texte: '',
      nbMots: 0,
    });
  });

  it('découpe docs/exemple-livre.txt en chapitres numérotés', async () => {
    const chemin = resolve(
      import.meta.dirname,
      '../../../../docs/exemple-livre.txt',
    );
    const chapitres = decouper(await readFile(chemin, 'utf8'));
    expect(chapitres.length).toBeGreaterThan(1);
    chapitres.forEach((c, i) => {
      expect(c.numero).toBe(i + 1);
      expect(c.nbMots).toBe(compterMots(c.texte));
      expect(c.texte).not.toMatch(/^\s|\s$/);
    });
  });
});
