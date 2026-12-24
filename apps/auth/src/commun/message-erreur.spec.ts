import { messageDe } from './message-erreur.js';

describe('messageDe', () => {
  it('cite chaque adresse essayée quand « localhost » ne répond pas', () => {
    const erreur = new AggregateError([
      new Error('connect ECONNREFUSED ::1:5432'),
      new Error('connect ECONNREFUSED 127.0.0.1:5432'),
    ]);
    expect(messageDe(erreur)).toBe(
      'connect ECONNREFUSED ::1:5432 ; connect ECONNREFUSED 127.0.0.1:5432',
    );
  });

  it('garde le message d’une erreur ordinaire', () => {
    expect(messageDe(new Error('panne'))).toBe('panne');
    expect(messageDe(new AggregateError([], 'groupe'))).toBe('groupe');
  });

  it.each([new Error(), new AggregateError([]), 'texte', undefined])(
    'ne renvoie jamais un message vide (%#)',
    (erreur) => {
      expect(messageDe(erreur)).toBe('cause inconnue');
    },
  );
});
