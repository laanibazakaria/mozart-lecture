import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { lireConfiguration } from './config.js';

const MINIMUM = { PGPASSWORD: 'secret-de-la-base' };
const LOCALE = {
  PORT: 3104,
  PGHOST: 'localhost',
  PGPORT: 5432,
  PGDATABASE: 'requetes',
  PGUSER: 'requetes',
  KAFKA_BROKERS: ['localhost:9094'],
  OUTBOX_INTERVALLE_MS: 1000,
};

describe('lireConfiguration', () => {
  it('complète les variables facultatives avec les valeurs locales', () => {
    expect(lireConfiguration(MINIMUM)).toEqual({ ...LOCALE, ...MINIMUM });
  });

  it('a les mêmes variables et valeurs par défaut que .env.exemple', () => {
    const exemple = parseEnv(
      readFileSync(`${import.meta.dirname}/../.env.exemple`, 'utf8'),
    );
    expect(lireConfiguration(exemple)).toEqual({
      ...LOCALE,
      PGPASSWORD: 'a-changer',
    });
    expect(Object.keys(exemple).toSorted()).toEqual(
      ['PGPASSWORD', ...Object.keys(LOCALE)].toSorted(),
    );
  });

  it('lit plusieurs brokers', () => {
    const lue = lireConfiguration({
      ...MINIMUM,
      KAFKA_BROKERS: 'kafka:9092, kafka-2:9092',
    });
    expect(lue.KAFKA_BROKERS).toEqual(['kafka:9092', 'kafka-2:9092']);
  });

  it.each([undefined, '', ' '])('exige PGPASSWORD (reçu : %j)', (valeur) => {
    expect(() => lireConfiguration({ PGPASSWORD: valeur })).toThrow(
      'PGPASSWORD : variable obligatoire',
    );
  });

  it.each([
    ['PORT', 'abc'],
    ['PORT', '70000'],
    ['PGPORT', '0'],
    ['PGPORT', '1.5'],
    ['KAFKA_BROKERS', 'sans-port'],
    ['KAFKA_BROKERS', 'kafka:70000'],
    ['KAFKA_BROKERS', 'kafka:9092,'],
    ['KAFKA_BROKERS', 'http://kafka:9092'],
    ['OUTBOX_INTERVALLE_MS', '0'],
    ['OUTBOX_INTERVALLE_MS', '99'],
    ['OUTBOX_INTERVALLE_MS', '1.5'],
    ['OUTBOX_INTERVALLE_MS', '60001'],
  ])('refuse %s=%s, sans citer la valeur', (nom, valeur) => {
    let message = '';
    try {
      lireConfiguration({ ...MINIMUM, [nom]: valeur });
    } catch (erreur) {
      message = (erreur as Error).message;
    }
    // Le message entier est connu : ni la valeur refusée ni le mot de passe n'y figurent.
    expect(message.replace(nom, 'VARIABLE')).toMatch(
      /^Configuration invalide \(voir apps\/requetes\/\.env\.exemple\)\. VARIABLE : (entier de 1 à 65535 attendu|adresses « hôte:port » attendues|entier de 100 à 60000 attendu \(millisecondes\))\.$/,
    );
  });

  it('énumère toutes les variables fautives', () => {
    expect(() => lireConfiguration({ PORT: 'x', KAFKA_BROKERS: 'y' })).toThrow(
      /PORT.*PGPASSWORD.*KAFKA_BROKERS|PORT.*KAFKA_BROKERS.*PGPASSWORD/,
    );
  });
});
