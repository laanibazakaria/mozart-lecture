import { ERREUR_MAX, lireRequeteStatut } from './requete-statut.js';

const ID = '6f1c2b9e-4a8d-4f61-9a55-2f4f1d3c8e10';
const REQUETE = 'c1d6a6e2-0b0e-4c4b-8a3e-7d8f0f5a2b11';
const RESULTAT = '675a1f0c9b3e4a2d1c0b9a87';
const message = (data: Record<string, unknown>, enveloppe = {}) => ({
  id: ID,
  type: 'requete.statut',
  version: 1,
  source: 'traitement',
  time: '2026-12-24T10:00:00.000Z',
  correlationId: 'c-1',
  data: { requeteId: REQUETE, ...data },
  ...enveloppe,
});

describe('lireRequeteStatut', () => {
  it('lit en_cours, sans résultat ni erreur', () => {
    expect(lireRequeteStatut(message({ statut: 'en_cours' }))).toEqual({
      id: ID,
      requeteId: REQUETE,
      statut: 'en_cours',
      resultatId: null,
      erreur: null,
    });
  });

  it('lit termine, avec son resultatId (le mediaId d’un audio est accepté)', () => {
    expect(
      lireRequeteStatut(
        message({ statut: 'termine', resultatId: RESULTAT, mediaId: RESULTAT }),
      ),
    ).toMatchObject({ statut: 'termine', resultatId: RESULTAT, erreur: null });
  });

  it('lit echec, avec son message d’erreur', () => {
    expect(
      lireRequeteStatut(
        message({ statut: 'echec', erreur: ' Chapitre introuvable. ' }),
      ),
    ).toMatchObject({ statut: 'echec', erreur: 'Chapitre introuvable.' });
  });

  it('fait échouer la demande même sans message d’erreur', () => {
    expect(lireRequeteStatut(message({ statut: 'echec' }))).toMatchObject({
      statut: 'echec',
      erreur: 'Le traitement a échoué.',
    });
  });

  it('retire le caractère nul et les caractères de contrôle, refusés par PostgreSQL', () => {
    expect(
      lireRequeteStatut(
        message({
          statut: 'echec',
          erreur: 'stderr\u0000 :\u0007 ligne 1\nligne 2',
        }),
      ),
    ).toMatchObject({ erreur: 'stderr : ligne 1\nligne 2' });
    expect(
      lireRequeteStatut(message({ statut: 'echec', erreur: '\u0000\u0000' })),
    ).toMatchObject({ erreur: 'Le traitement a échoué.' });
  });

  it(`coupe une erreur à ${ERREUR_MAX} caractères`, () => {
    const lu = lireRequeteStatut(
      message({ statut: 'echec', erreur: 'x'.repeat(2000) }),
    );
    expect(typeof lu === 'object' && lu.erreur?.length).toBe(ERREUR_MAX);
  });

  it.each<[string, unknown]>([
    ['texte', 'illisible'],
    ['null', null],
    ['tableau', []],
    ['id', message({ statut: 'en_cours' }, { id: 'x' })],
    ['type', message({ statut: 'en_cours' }, { type: 'requete.soumise' })],
    ['version', message({ statut: 'en_cours' }, { version: 2 })],
    ['data', message({}, { data: 'x' })],
    ['requeteId', message({ statut: 'en_cours', requeteId: 'x' })],
    ['statut en_attente', message({ statut: 'en_attente' })],
    ['statut inconnu', message({ statut: 'fini' })],
    ['termine sans resultatId', message({ statut: 'termine' })],
    ['resultatId mal formé', message({ statut: 'termine', resultatId: 'ABC' })],
  ])('refuse un message invalide (%s), sans citer son contenu', (_, recu) => {
    const lu = lireRequeteStatut(recu);
    expect(typeof lu).toBe('string');
    expect(lu).not.toContain('requete.soumise');
  });
});
