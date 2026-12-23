import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { lireConfiguration } from './config.js';

const DEFAUTS = {
  PORT: 8080,
  AUTH_URL: 'http://localhost:3101',
  CATALOGUE_URL: 'http://localhost:3102',
  CONTENU_URL: 'http://localhost:3103',
  REQUETES_URL: 'http://localhost:3104',
  JWKS_URL: 'http://localhost:3101/.well-known/jwks.json',
  JWT_EMETTEUR: 'mozart-auth',
  JWT_AUDIENCE: 'mozart',
  LIMITE_REQUETES_PAR_MINUTE: 300,
  DELAI_SERVICE_MS: 10_000,
};

describe('lireConfiguration', () => {
  it('a une valeur par défaut pour chaque variable, absente ou vide', () => {
    expect(lireConfiguration({})).toEqual(DEFAUTS);
    expect(lireConfiguration({ PORT: ' ', AUTH_URL: '' })).toEqual(DEFAUTS);
  });

  it('a les mêmes valeurs par défaut que .env.exemple', () => {
    const exemple = parseEnv(
      readFileSync(`${import.meta.dirname}/../.env.exemple`, 'utf8'),
    );
    expect(Object.keys(exemple).toSorted()).toEqual(
      Object.keys(DEFAUTS).toSorted(),
    );
    expect(lireConfiguration(exemple)).toEqual(DEFAUTS);
  });

  it('lit les adresses des services, barre finale comprise', () => {
    const lue = lireConfiguration({
      AUTH_URL: 'http://auth:3101/',
      JWKS_URL: 'http://auth:3101/.well-known/jwks.json',
    });
    expect(lue.AUTH_URL).toBe('http://auth:3101');
    expect(lue.JWKS_URL).toBe('http://auth:3101/.well-known/jwks.json');
  });

  it.each([
    ['PORT', 'abc'],
    ['PORT', '70000'],
    ['LIMITE_REQUETES_PAR_MINUTE', '0'],
    ['DELAI_SERVICE_MS', '1.5'],
    ['AUTH_URL', 'auth:3101'],
    ['CATALOGUE_URL', 'ftp://catalogue'],
    ['CONTENU_URL', 'http://contenu:3103/internal'],
    ['REQUETES_URL', 'http://requetes:3104/?a=1'],
    ['REQUETES_URL', 'http://nom:secret@requetes:3104'],
    ['JWKS_URL', 'pas une adresse'],
  ])('refuse %s=%s, sans citer la valeur', (nom, valeur) => {
    let message = '';
    try {
      lireConfiguration({ [nom]: valeur });
    } catch (erreur) {
      message = (erreur as Error).message;
    }
    // Le message entier est connu : la valeur refusée n'y figure donc pas.
    expect(message.replace(nom, 'VARIABLE')).toMatch(
      /^Configuration invalide \(voir apps\/gateway\/\.env\.exemple\)\. VARIABLE : (entier de 1 à (65535|1000000|600000) attendu|adresse http ou https attendue|origine seule attendue, sans chemin)\.$/,
    );
  });

  it('énumère toutes les variables fautives', () => {
    expect(() => lireConfiguration({ PORT: 'x', JWKS_URL: 'y' })).toThrow(
      /PORT.*JWKS_URL/,
    );
  });
});
