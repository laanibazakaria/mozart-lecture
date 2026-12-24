import { readFileSync } from 'node:fs';
import {
  lireContenuImporte,
  TOPIC_CONTENU_IMPORTE,
} from './contenu-importe.js';

const ID = '6f1c2b9e-4a8d-4f61-9a55-2f4f1d3c8e10';
const LIVRE = 'c1d6a6e2-0b0e-4c4b-8a3e-7d8f0f5a2b11';
const DATA = { livreId: LIVRE, nbChapitres: 3, nbMots: 5210 };
const MESSAGE = {
  id: ID,
  type: 'contenu.importe',
  version: 1,
  source: 'contenu',
  time: '2026-12-08T10:15:30.000Z',
  correlationId: 'essai',
  data: DATA,
};

describe('lireContenuImporte', () => {
  it('lit un événement du contrat, même avec un champ en plus', () => {
    const attendu = { id: ID, ...DATA };
    expect(lireContenuImporte(MESSAGE)).toEqual(attendu);
    expect(
      lireContenuImporte({ ...MESSAGE, data: { ...DATA, nouveau: 1 } }),
    ).toEqual(attendu);
  });

  it('emploie le topic du contrat', () => {
    const contrat = readFileSync(
      `${import.meta.dirname}/../../../../docs/contrats/evenements.md`,
      'utf8',
    );
    expect(contrat).toContain(`| ${TOPIC_CONTENU_IMPORTE} | 3 | livreId |`);
  });

  it.each<[string, unknown]>([
    ['JSON', '{"id":'],
    ['JSON', null],
    ['JSON', [MESSAGE]],
    ['« id »', Buffer.from([0, 1])],
    ['« id »', { ...MESSAGE, id: 'secret' }],
    ['« type »', { ...MESSAGE, type: 'secret' }],
    ['« version »', { ...MESSAGE, version: 2 }],
    ['« version »', { ...MESSAGE, version: '1' }],
    ['« data »', { ...MESSAGE, data: null }],
    ['« data.livreId »', { ...MESSAGE, data: { ...DATA, livreId: 'secret' } }],
    [
      '« data.nbChapitres »',
      { ...MESSAGE, data: { ...DATA, nbChapitres: -1 } },
    ],
    [
      '« data.nbChapitres »',
      { ...MESSAGE, data: { ...DATA, nbChapitres: 1.5 } },
    ],
    ['« data.nbMots »', { ...MESSAGE, data: { ...DATA, nbMots: '5210' } }],
    // Au-delà du type integer, PostgreSQL refuserait toujours : la partition serait bloquée.
    ['« data.nbMots »', { ...MESSAGE, data: { ...DATA, nbMots: 2 ** 31 } }],
  ])('refuse : %s, sans citer le contenu (%#)', (raison, message) => {
    const lu = lireContenuImporte(message);
    expect(lu).toBeTypeOf('string');
    expect(lu).toContain(raison);
    expect(lu).not.toContain('secret');
  });
});
