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
}

const PORT_MAX = 65_535;
const BROKER = /^[\w.-]+:(\d{1,5})$/;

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

  const brokers = (nom: string, defaut: string): string[] => {
    const adresses = (lire(nom) ?? defaut).split(',').map((a) => a.trim());
    if (!adresses.every((a) => estPort(Number(BROKER.exec(a)?.[1])))) {
      problemes.push(`${nom} : adresses « hôte:port » attendues`);
    }
    return adresses;
  };

  const configuration: Configuration = {
    PORT: port('PORT', 3102),
    PGHOST: lire('PGHOST') ?? 'localhost',
    PGPORT: port('PGPORT', 5432),
    PGDATABASE: lire('PGDATABASE') ?? 'catalogue',
    PGUSER: lire('PGUSER') ?? 'catalogue',
    PGPASSWORD: obligatoire('PGPASSWORD'),
    KAFKA_BROKERS: brokers('KAFKA_BROKERS', 'localhost:9094'),
  };

  if (problemes.length > 0) {
    throw new Error(
      `Configuration invalide (voir apps/catalogue/.env.exemple). ${problemes.join(' ; ')}.`,
    );
  }
  return configuration;
}

const estPort = (nombre: number): boolean =>
  Number.isInteger(nombre) && nombre >= 1 && nombre <= PORT_MAX;
