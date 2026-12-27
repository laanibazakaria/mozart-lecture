import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { lireConfiguration } from './config.js';

const LOCALE = {
  PORT: 3105,
  KAFKA_BROKERS: ['localhost:9094'],
  CONTENU_URL: 'http://localhost:3103',
  DELAI_TRAITEMENT_MS: 2000,
  AUDIO_MAX_CARACTERES: 1500,
  MOTEUR_AUDIO: 'espeak-ng',
  VOIX_AUDIO: 'fr',
  VITESSE_AUDIO: 140,
  PAUSE_MOTS_AUDIO: 3,
  TENTATIVES_MAX: 3,
};

describe('lireConfiguration', () => {
  it('a une valeur locale pour chaque variable, absente ou vide', () => {
    expect(lireConfiguration({})).toEqual(LOCALE);
    const vides = Object.fromEntries(
      Object.keys(LOCALE).map((nom) => [nom, ' ']),
    );
    expect(lireConfiguration(vides)).toEqual(LOCALE);
  });

  it('a les mêmes variables et valeurs par défaut que .env.exemple', () => {
    const exemple = parseEnv(
      readFileSync(`${import.meta.dirname}/../.env.exemple`, 'utf8'),
    );
    expect(lireConfiguration(exemple)).toEqual(LOCALE);
    expect(Object.keys(exemple).toSorted()).toEqual(
      Object.keys(LOCALE).toSorted(),
    );
  });

  it('lit les valeurs de compose.yaml', () => {
    expect(
      lireConfiguration({
        PORT: '3105',
        KAFKA_BROKERS: 'kafka:9092',
        CONTENU_URL: 'http://contenu:3103',
        DELAI_TRAITEMENT_MS: '2000',
        AUDIO_MAX_CARACTERES: '1500',
        MOTEUR_AUDIO: 'piper',
        VOIX_AUDIO: 'fr',
        VITESSE_AUDIO: '140',
        PAUSE_MOTS_AUDIO: '3',
        TENTATIVES_MAX: '3',
      }),
    ).toEqual({
      ...LOCALE,
      KAFKA_BROKERS: ['kafka:9092'],
      CONTENU_URL: 'http://contenu:3103',
      MOTEUR_AUDIO: 'piper',
    });
  });

  it('lit plusieurs brokers', () => {
    expect(
      lireConfiguration({ KAFKA_BROKERS: 'kafka:9092, kafka-2:9092' })
        .KAFKA_BROKERS,
    ).toEqual(['kafka:9092', 'kafka-2:9092']);
  });

  it('retire la barre finale de CONTENU_URL', () => {
    expect(
      lireConfiguration({ CONTENU_URL: 'http://contenu:3103/' }).CONTENU_URL,
    ).toBe('http://contenu:3103');
  });

  it.each<[keyof typeof LOCALE, string, unknown]>([
    ['PORT', '1', 1],
    ['PORT', '65535', 65_535],
    ['DELAI_TRAITEMENT_MS', '0', 0],
    ['DELAI_TRAITEMENT_MS', '60000', 60_000],
    ['AUDIO_MAX_CARACTERES', '1', 1],
    ['AUDIO_MAX_CARACTERES', '5000', 5000],
    ['TENTATIVES_MAX', '1', 1],
    ['TENTATIVES_MAX', '5', 5],
    ['VITESSE_AUDIO', '100', 100],
    ['VITESSE_AUDIO', '300', 300],
    ['PAUSE_MOTS_AUDIO', '0', 0],
    ['PAUSE_MOTS_AUDIO', '5', 5],
    ['VOIX_AUDIO', 'en-us', 'en-us'],
    ['VOIX_AUDIO', 'fr+f3', 'fr+f3'],
    ['VOIX_AUDIO', 'mb-fr1', 'mb-fr1'],
  ])('accepte %s=%s', (nom, valeur, attendu) => {
    expect(lireConfiguration({ [nom]: valeur })[nom]).toBe(attendu);
  });

  const BROKERS = 'adresses « hôte:port » attendues';
  const ORIGINE = 'origine http ou https attendue, sans chemin ni identifiant';
  const VOIX = "voix d'espeak-ng attendue, comme fr ou en-us";
  // Le message entier est comparé : la valeur refusée n'y figure donc pas.
  it.each([
    ['PORT', 'abc', 'entier de 1 à 65535 attendu'],
    ['PORT', '0', 'entier de 1 à 65535 attendu'],
    ['PORT', '65536', 'entier de 1 à 65535 attendu'],
    ['PORT', '1e3', 'entier de 1 à 65535 attendu'],
    ['KAFKA_BROKERS', 'sans-port', BROKERS],
    ['KAFKA_BROKERS', 'kafka:70000', BROKERS],
    ['KAFKA_BROKERS', 'kafka:9092,', BROKERS],
    ['KAFKA_BROKERS', 'http://kafka:9092', BROKERS],
    ['CONTENU_URL', 'contenu:3103', ORIGINE],
    ['CONTENU_URL', 'ftp://contenu', ORIGINE],
    ['CONTENU_URL', 'http://contenu:3103/internal', ORIGINE],
    ['CONTENU_URL', 'http://nom:secret@contenu:3103', ORIGINE],
    ['DELAI_TRAITEMENT_MS', '-1', 'entier de 0 à 60000 attendu'],
    ['DELAI_TRAITEMENT_MS', '60001', 'entier de 0 à 60000 attendu'],
    ['AUDIO_MAX_CARACTERES', '0', 'entier de 1 à 5000 attendu'],
    ['AUDIO_MAX_CARACTERES', '5001', 'entier de 1 à 5000 attendu'],
    ['AUDIO_MAX_CARACTERES', '1.5', 'entier de 1 à 5000 attendu'],
    ['TENTATIVES_MAX', '0', 'entier de 1 à 5 attendu'],
    ['TENTATIVES_MAX', '6', 'entier de 1 à 5 attendu'],
    ['VITESSE_AUDIO', '99', 'entier de 100 à 300 attendu'],
    ['VITESSE_AUDIO', '301', 'entier de 100 à 300 attendu'],
    ['PAUSE_MOTS_AUDIO', '-1', 'entier de 0 à 5 attendu'],
    ['PAUSE_MOTS_AUDIO', '6', 'entier de 0 à 5 attendu'],
    ['MOTEUR_AUDIO', 'autre', 'espeak-ng ou piper attendu'],
    ['VOIX_AUDIO', '--help', VOIX],
    ['VOIX_AUDIO', '-f/etc/passwd', VOIX],
    ['VOIX_AUDIO', '../fr', VOIX],
    ['VOIX_AUDIO', 'fr; ls', VOIX],
  ])('refuse %s=%s, sans citer la valeur', (nom, valeur, regle) => {
    expect(() => lireConfiguration({ [nom]: valeur })).toThrow(
      new Error(
        `Configuration invalide (voir apps/traitement/.env.exemple). ${nom} : ${regle}.`,
      ),
    );
  });

  it('énumère toutes les variables fautives', () => {
    expect(() =>
      lireConfiguration({ PORT: 'x', KAFKA_BROKERS: 'y', VOIX_AUDIO: '-' }),
    ).toThrow(/PORT.*KAFKA_BROKERS.*VOIX_AUDIO/);
  });
});
