/** Variables d'environnement du service, lues et validées une fois, au démarrage. */
export interface Configuration {
  PORT: number;
  PGHOST: string;
  PGPORT: number;
  PGDATABASE: string;
  PGUSER: string;
  PGPASSWORD: string;
  /** Adresses « hôte:port » des brokers Kafka. */
  KAFKA_BROKERS: string[];
  /** Intervalle entre deux passages du relais de l'outbox, en millisecondes. */
  OUTBOX_INTERVALLE_MS: number;
}

const PORT_MAX = 65_535;
const BROKER = /^[\w.-]+:(\d{1,5})$/;
const INTERVALLE_MIN_MS = 100;
const INTERVALLE_MAX_MS = 60_000;

/**
 * Lit la configuration ; lève une erreur qui énumère toutes les variables fautives.
 * Le message ne cite jamais une valeur : elle peut être secrète.
 */
export function lireConfiguration(env: Record<string, unknown>): Configuration {
  const problemes: string[] = [];

  // Une variable vide compte comme absente : PGPASSWORD= est un oubli, pas un choix.
  const lire = (nom: string): string | undefined => {
    const valeur = env[nom];
    return typeof valeur === 'string' && valeur.trim() !== ''
      ? valeur
      : undefined;
  };

  const obligatoire = (nom: string): string => {
    const valeur = lire(nom);
    if (valeur === undefined) problemes.push(`${nom} : variable obligatoire`);
    return valeur ?? '';
  };

  const port = (nom: string, defaut: number): number => {
    const valeur = lire(nom);
    if (valeur === undefined) return defaut;
    const nombre = Number(valeur);
    if (!estPort(nombre)) {
      problemes.push(`${nom} : entier de 1 à ${PORT_MAX} attendu`);
    }
    return nombre;
  };

  const intervalle = (nom: string, defaut: number): number => {
    const valeur = lire(nom);
    if (valeur === undefined) return defaut;
    const nombre = Number(valeur);
    if (
      !Number.isInteger(nombre) ||
      nombre < INTERVALLE_MIN_MS ||
      nombre > INTERVALLE_MAX_MS
    ) {
      problemes.push(
        `${nom} : entier de ${INTERVALLE_MIN_MS} à ${INTERVALLE_MAX_MS} attendu (millisecondes)`,
      );
    }
    return nombre;
  };

  const brokers = (nom: string, defaut: string): string[] => {
    const adresses = (lire(nom) ?? defaut).split(',').map((a) => a.trim());
    if (!adresses.every((a) => estPort(Number(BROKER.exec(a)?.[1])))) {
      problemes.push(`${nom} : adresses « hôte:port » attendues`);
    }
    return adresses;
  };

  const configuration: Configuration = {
    PORT: port('PORT', 3104),
    PGHOST: lire('PGHOST') ?? 'localhost',
    PGPORT: port('PGPORT', 5432),
    PGDATABASE: lire('PGDATABASE') ?? 'requetes',
    PGUSER: lire('PGUSER') ?? 'requetes',
    PGPASSWORD: obligatoire('PGPASSWORD'),
    KAFKA_BROKERS: brokers('KAFKA_BROKERS', 'localhost:9094'),
    OUTBOX_INTERVALLE_MS: intervalle('OUTBOX_INTERVALLE_MS', 1000),
  };

  if (problemes.length > 0) {
    throw new Error(
      `Configuration invalide (voir apps/requetes/.env.exemple). ${problemes.join(' ; ')}.`,
    );
  }
  return configuration;
}

const estPort = (nombre: number): boolean =>
  Number.isInteger(nombre) && nombre >= 1 && nombre <= PORT_MAX;
