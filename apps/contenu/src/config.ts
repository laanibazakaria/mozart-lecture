/** Variables d'environnement du service, lues et validées une fois, au démarrage. */
export interface Configuration {
  PORT: number;
  MONGO_URL: string;
  KAFKA_BROKERS: string[];
  /** Taille maximale du texte importé, en octets (TAILLE_MAX_FICHIER_MO). */
  TAILLE_MAX_FICHIER: number;
  /** Taille maximale d'un audio reçu de traitement, en octets (TAILLE_MAX_AUDIO_MO). */
  TAILLE_MAX_AUDIO: number;
}

const PORT_MAX = 65_535;
const MO = 1024 * 1024;
const BROKER = /^[\w.-]+:\d{1,5}$/;

/**
 * Lit la configuration ; lève une erreur qui énumère toutes les variables fautives.
 * Le message ne cite jamais une valeur : MONGO_URL contient un mot de passe.
 */
export function lireConfiguration(env: Record<string, unknown>): Configuration {
  const problemes: string[] = [];

  // Une variable vide compte comme absente : MONGO_URL= est un oubli, pas un choix.
  const lire = (nom: string): string | undefined => {
    const valeur = env[nom];
    return typeof valeur === 'string' && valeur.trim() !== ''
      ? valeur.trim()
      : undefined;
  };

  const entier = (nom: string, defaut: number, max: number): number => {
    const valeur = lire(nom);
    if (valeur === undefined) return defaut;
    const nombre = Number(valeur);
    if (!Number.isInteger(nombre) || nombre < 1 || nombre > max) {
      problemes.push(`${nom} : entier de 1 à ${max} attendu`);
    }
    return nombre;
  };

  const mongo = lire('MONGO_URL');
  if (mongo === undefined) {
    problemes.push('MONGO_URL : variable obligatoire');
  } else if (!/^mongodb(\+srv)?:\/\//.test(mongo)) {
    problemes.push('MONGO_URL : adresse mongodb://… attendue');
  }

  const brokers = (lire('KAFKA_BROKERS') ?? 'localhost:9094')
    .split(',')
    .map((b) => b.trim())
    .filter(Boolean);
  if (brokers.length === 0 || !brokers.every((b) => BROKER.test(b))) {
    problemes.push(
      'KAFKA_BROKERS : liste « hôte:port » séparée par des virgules',
    );
  }

  const configuration: Configuration = {
    PORT: entier('PORT', 3103, PORT_MAX),
    MONGO_URL: mongo ?? '',
    KAFKA_BROKERS: brokers,
    TAILLE_MAX_FICHIER: entier('TAILLE_MAX_FICHIER_MO', 2, 64) * MO,
    TAILLE_MAX_AUDIO: entier('TAILLE_MAX_AUDIO_MO', 32, 256) * MO,
  };

  if (problemes.length > 0) {
    throw new Error(
      `Configuration invalide (voir apps/contenu/.env.exemple). ${problemes.join(' ; ')}.`,
    );
  }
  return configuration;
}
