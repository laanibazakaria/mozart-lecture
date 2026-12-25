import { lireRequeteSoumise } from './evenements.js';

const REQUETE = 'c1d6a6e2-0b0e-4c4b-8a3e-7d8f0f5a2b11';
const LIVRE = '6f1c2b9e-4a8d-4f61-9a55-2f4f1d3c8e10';
const message = (data: Record<string, unknown> = {}, enveloppe = {}) => ({
  id: LIVRE,
  type: 'requete.soumise',
  version: 1,
  source: 'requetes',
  time: '2026-12-24T10:00:00.000Z',
  correlationId: 'c-1',
  data: {
    requeteId: REQUETE,
    utilisateurId: LIVRE,
    livreId: LIVRE,
    chapitre: 2,
    type: 'RESUME',
    ...data,
  },
  ...enveloppe,
});

describe('lireRequeteSoumise', () => {
  it.each(['RESUME', 'AUDIO'])('lit une demande %s', (type) => {
    expect(lireRequeteSoumise(message({ type }))).toEqual({
      requeteId: REQUETE,
      livreId: LIVRE,
      chapitre: 2,
      type,
    });
  });

  it('accepte un champ en plus : le contrat peut en ajouter', () => {
    expect(
      lireRequeteSoumise(message({ langue: 'fr' }, { priorite: 1 })),
    ).not.toHaveProperty('refus');
  });

  it.each<[string, unknown]>([
    ['texte illisible', 'illisible'],
    ['null', null],
    ['tableau', []],
    ['sans data', message({}, { data: 'x' })],
    ['requeteId mal formé', message({ requeteId: 'x' })],
    ['autre événement', message({}, { type: 'requete.statut' })],
  ])('refuse sans connaître la demande : %s', (_, recu) => {
    expect(lireRequeteSoumise(recu)).toEqual({
      refus: expect.any(String),
      requeteId: null,
    });
  });

  it.each<[string, unknown]>([
    ['id', message({}, { id: 'x' })],
    ['version', message({}, { version: 2 })],
    ['livreId', message({ livreId: '../../secret' })],
    ['chapitre', message({ chapitre: 0 })],
    ['chapitre', message({ chapitre: '2' })],
    ['chapitre', message({ chapitre: 1.5 })],
    ['data.type', message({ type: 'TRADUCTION' })],
    ['data.type', message({ type: 'toString' })],
  ])('refuse en nommant la demande : %s', (champ, recu) => {
    const lu = lireRequeteSoumise(recu);
    expect(lu).toEqual({
      refus: expect.stringContaining(champ),
      requeteId: REQUETE,
    });
    expect(JSON.stringify(lu)).not.toMatch(/secret|TRADUCTION/);
  });
});
