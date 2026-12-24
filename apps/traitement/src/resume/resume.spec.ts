import { readFileSync } from 'node:fs';
import { motsUtiles } from './mots-vides.js';
import { decouperEnPhrases } from './phrases.js';
import { choisirPhrases, noterPhrases, resumer } from './resume.js';

const LIVRE = readFileSync(
  `${import.meta.dirname}/../../../../docs/exemple-livre.txt`,
  'utf8',
);
const TRAVERSEE = LIVRE.split(/^## .*$/m)[2].trim();

describe('motsUtiles', () => {
  it('retire les mots vides et les élisions, garde les répétitions', () => {
    expect(motsUtiles("L’enfant et l'ENFANT, dans la forêt : 12 !")).toEqual([
      'enfant',
      'enfant',
      'forêt',
    ]);
  });

  it('confond les deux écritures d’une lettre accentuée', () => {
    expect(motsUtiles('fore\u0302t')).toEqual(motsUtiles('forêt'));
  });
});

describe('noterPhrases', () => {
  it('donne la fréquence moyenne des mots utiles', () => {
    // chat : 2 fois ; les huit autres mots : 1 fois.
    expect(
      noterPhrases([
        'Chat noir dort mange boit.',
        'Chat blanc court saute grimpe.',
      ]),
    ).toEqual([6 / 5, 6 / 5]);
  });

  it('n’avantage pas une phrase longue', () => {
    const [courte, longue] = noterPhrases([
      'Train gare train gare train.',
      'Train gare valise manteau chapeau parapluie journal billet montre lampe.',
    ]);
    expect(courte).toBeGreaterThan(longue);
  });

  it('n’avantage pas une phrase d’un seul mot fréquent', () => {
    const [appel, phrase] = noterPhrases([
      'Marie !',
      'Marie range la valise rouge près du train.',
      'Marie ferme la valise.',
    ]);
    expect(appel).toBeLessThan(phrase);
  });

  it('compte sans se tromper un mot comme « constructor »', () => {
    expect(noterPhrases(['constructor'])).toEqual([1 / 5]);
  });
});

describe('choisirPhrases', () => {
  it.each([
    [0, 0],
    [1, 1],
    [2, 1],
    [4, 1],
    [5, 2],
    [7, 2],
    [9, 3],
    [100, 33],
  ])('sur %i phrases, en garde %i', (total, gardees) => {
    expect(choisirPhrases(Array<number>(total).fill(1))).toHaveLength(gardees);
  });

  it('prend les meilleures notes, dans l’ordre du texte', () => {
    expect(choisirPhrases([1, 5, 2, 0, 9, 3])).toEqual([1, 4]);
  });

  it('à note égale, prend la première du texte', () => {
    expect(choisirPhrases([1, 2, 2, 2])).toEqual([1]);
  });
});

describe('resumer', () => {
  it('résume un chapitre de docs/exemple-livre.txt', () => {
    expect(decouperEnPhrases(TRAVERSEE)).toHaveLength(7);
    expect(resumer(TRAVERSEE)).toMatchInlineSnapshot(
      `"Un vieil homme raconte à sa voisine les hivers de son enfance. Le soir venu, le train ralentit à l'approche du fleuve."`,
    );
  });

  it('donne toujours le même résumé pour le même texte', () => {
    const resumes = new Set(
      Array.from({ length: 50 }, () => resumer(TRAVERSEE)),
    );
    expect(resumes.size).toBe(1);
  });

  it.each([
    [
      'une seule phrase',
      'Le train quitte la gare.',
      'Le train quitte la gare.',
    ],
    ['sans ponctuation', 'le train quitte la gare', 'le train quitte la gare'],
    [
      'seulement des mots vides',
      'Il est là. Elle y est. Nous aussi. Et vous ?',
      'Il est là.',
    ],
    ['texte vide', ' \n ', ''],
  ])('%s', (_, texte, attendu) => {
    expect(resumer(texte)).toBe(attendu);
  });

  it('résume un texte anglais, sans compter les mots vides anglais', () => {
    expect(
      resumer(
        'The harbour was quiet. It was what it was, and that was that. ' +
          'Boats left the harbour before the storm reached the harbour wall.',
      ),
    ).toBe('Boats left the harbour before the storm reached the harbour wall.');
  });

  it('résume 2 Mo sans ponctuation en moins de 1 Mo', () => {
    const texte = 'été "train" gare '.repeat(110_000);
    expect(Buffer.byteLength(texte)).toBeGreaterThan(2_000_000);
    const json = JSON.stringify(resumer(texte));
    expect(Buffer.byteLength(json)).toBeLessThan(1_000_000);
  });
});
