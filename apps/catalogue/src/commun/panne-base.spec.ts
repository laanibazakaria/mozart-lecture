import { QueryFailedError } from 'typeorm';
import { estPanneBase } from './panne-base.js';

const avecCode = (code: string, message = 'x') =>
  Object.assign(new Error(message), { code });
const deRequete = (erreur: Error) =>
  new QueryFailedError('SELECT 1', [], erreur);

describe('estPanneBase', () => {
  it.each<[string, unknown]>([
    ['connexion refusée', avecCode('ECONNREFUSED')],
    [
      'localhost, deux adresses',
      Object.assign(new AggregateError([]), { code: 'ECONNREFUSED' }),
    ],
    ['connexion coupée', new Error('Connection terminated unexpectedly')],
    [
      'connexion trop lente',
      new Error('Connection terminated due to connection timeout'),
    ],
    [
      'aucune connexion libre',
      new Error('timeout exceeded when trying to connect'),
    ],
    ['base figée', deRequete(new Error('Query read timeout'))],
    ['requête trop longue', deRequete(avecCode('57014'))],
    ['base en cours d’arrêt', deRequete(avecCode('57P01'))],
    ['base en cours de démarrage', avecCode('57P03')],
  ])('reconnaît : %s', (_, erreur) => {
    expect(estPanneBase(erreur)).toBe(true);
  });

  it.each<[string, unknown]>([
    ['contrainte violée', deRequete(avecCode('23514'))],
    ['syntaxe SQL', deRequete(avecCode('42601'))],
    ['défaut du code', new TypeError('x is undefined')],
    ['autre valeur', 'ECONNREFUSED'],
    ['rien', undefined],
  ])('laisse en 500 : %s', (_, erreur) => {
    expect(estPanneBase(erreur)).toBe(false);
  });
});
