import { QueryFailedError } from 'typeorm';
import { estPanneBase } from './panne-base.js';

const avecCode = (code: string) => Object.assign(new Error('x'), { code });
const deRequete = (erreur: Error) =>
  new QueryFailedError('SELECT 1', [], erreur);

describe('estPanneBase', () => {
  it.each([
    'ECONNREFUSED',
    'ECONNRESET',
    'ENOTFOUND',
    '08006',
    '53300',
    '57014',
    '57P01',
    '57P02',
    '57P03',
  ])('reconnaît le code %s, enveloppé ou non par TypeORM', (code) => {
    expect(estPanneBase(avecCode(code))).toBe(true);
    expect(estPanneBase(deRequete(avecCode(code)))).toBe(true);
  });

  it.each([
    'Connection terminated',
    'Connection terminated unexpectedly',
    'Connection terminated due to connection timeout',
    'Query read timeout',
    'timeout expired',
    'timeout exceeded when trying to connect',
    'Client has encountered a connection error and is not queryable',
    'Client was closed and is not queryable',
  ])('reconnaît le message du pilote : %s', (message) => {
    expect(estPanneBase(new Error(message))).toBe(true);
    expect(estPanneBase(deRequete(new Error(message)))).toBe(true);
  });

  it('reconnaît les erreurs regroupées de « localhost »', () => {
    expect(estPanneBase(new AggregateError([avecCode('ECONNREFUSED')]))).toBe(
      true,
    );
  });

  it.each<[string, unknown]>([
    ['contrainte violée', deRequete(avecCode('23505'))],
    ['syntaxe SQL', deRequete(avecCode('42601'))],
    ['mot de passe refusé', avecCode('28P01')],
    ['base supprimée', avecCode('57P04')],
    ['erreurs regroupées sans rapport', new AggregateError([new Error('x')])],
    ['défaut du code', new TypeError('x is undefined')],
    ['autre valeur', 'ECONNREFUSED'],
    ['rien', undefined],
  ])('laisse en 500 : %s', (_, erreur) => {
    expect(estPanneBase(erreur)).toBe(false);
  });
});
