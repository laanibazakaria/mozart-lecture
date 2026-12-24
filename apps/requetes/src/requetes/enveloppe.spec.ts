import { enveloppeSoumise, versPublique } from './enveloppe.js';
import { Requete } from './requete.entity.js';

const date = new Date('2026-12-24T10:15:30.000Z');
const requete = Object.assign(new Requete(), {
  id: '0b6f8c1e-1d2a-4f3b-9c4d-5e6f7a8b9c0d',
  utilisateurId: '1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f',
  livreId: '2d3e4f5a-6b7c-4d8e-9f0a-1b2c3d4e5f6a',
  chapitre: 2,
  type: 'RESUME',
  statut: 'en_attente',
  resultatId: null,
  erreur: null,
  cleIdempotence: 'cle-secrete',
  creeLe: date,
  majLe: date,
});

describe('enveloppe et ressource d’une demande', () => {
  it('écrit requete.soumise dans l’enveloppe du contrat', () => {
    expect(enveloppeSoumise(requete, 'message-1', 'correlation-1')).toEqual({
      id: 'message-1',
      type: 'requete.soumise',
      version: 1,
      source: 'requetes',
      time: '2026-12-24T10:15:30.000Z',
      correlationId: 'correlation-1',
      data: {
        requeteId: requete.id,
        utilisateurId: requete.utilisateurId,
        livreId: requete.livreId,
        chapitre: 2,
        type: 'RESUME',
      },
    });
  });

  it('renvoie la ressource Requete du contrat, sans utilisateur ni clé', () => {
    const publique = versPublique(requete);
    expect(Object.keys(publique).toSorted()).toEqual(
      [
        'id',
        'livreId',
        'chapitre',
        'type',
        'statut',
        'resultatId',
        'erreur',
        'creeLe',
        'majLe',
      ].toSorted(),
    );
    expect(publique.creeLe).toBe('2026-12-24T10:15:30.000Z');
  });
});
