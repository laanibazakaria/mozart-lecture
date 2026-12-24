import { lireConfiguration } from './config.js';

describe('lireConfiguration', () => {
  it('donne les valeurs par défaut du développement local', () => {
    expect(
      lireConfiguration({ MONGO_URL: 'mongodb://localhost/contenu' }),
    ).toEqual({
      PORT: 3103,
      MONGO_URL: 'mongodb://localhost/contenu',
      KAFKA_BROKERS: ['localhost:9094'],
      TAILLE_MAX_FICHIER: 2 * 1024 * 1024,
      TAILLE_MAX_AUDIO: 32 * 1024 * 1024,
    });
  });

  it('lit une liste de brokers', () => {
    const config = lireConfiguration({
      MONGO_URL: 'mongodb://m/contenu',
      KAFKA_BROKERS: 'kafka:9092, autre:9093',
    });
    expect(config.KAFKA_BROKERS).toEqual(['kafka:9092', 'autre:9093']);
  });

  it('énumère toutes les variables fautives, sans citer de valeur', () => {
    const lire = () =>
      lireConfiguration({
        MONGO_URL: 'postgres://secret@hote',
        PORT: '0',
        KAFKA_BROKERS: 'sans-port',
        TAILLE_MAX_FICHIER_MO: 'deux',
      });
    expect(lire).toThrow(
      /MONGO_URL.*KAFKA_BROKERS.*PORT.*TAILLE_MAX_FICHIER_MO/,
    );
    expect(lire).not.toThrow(/secret/);
  });

  it('exige MONGO_URL, même vide', () => {
    expect(() => lireConfiguration({ MONGO_URL: '  ' })).toThrow(
      /MONGO_URL : variable obligatoire/,
    );
  });
});
