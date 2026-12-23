import { ADRESSE, LONGUEUR_MAX_ADRESSE } from './commun/adresse.js';

/** Variables d'environnement du service, lues et validées une fois, au démarrage. */
export interface Configuration {
  PORT: number;
  PGHOST: string;
  PGPORT: number;
  PGDATABASE: string;
  PGUSER: string;
  PGPASSWORD: string;
  JWT_EMETTEUR: string;
  JWT_AUDIENCE: string;
  JWT_DUREE_S: number;
  ENSEIGNANT_EMAIL: string;
  ENSEIGNANT_MOT_DE_PASSE: string;
}

const PORT_MAX = 65_535;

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

  const entier = (nom: string, defaut: number, max: number): number => {
    const valeur = lire(nom);
    if (valeur === undefined) return defaut;
    const nombre = Number(valeur);
    if (!Number.isInteger(nombre) || nombre < 1 || nombre > max) {
      problemes.push(`${nom} : entier de 1 à ${max} attendu`);
    }
    return nombre;
  };

  const configuration: Configuration = {
    PORT: entier('PORT', 3101, PORT_MAX),
    PGHOST: lire('PGHOST') ?? 'localhost',
    PGPORT: entier('PGPORT', 5432, PORT_MAX),
    PGDATABASE: lire('PGDATABASE') ?? 'auth',
    PGUSER: lire('PGUSER') ?? 'auth',
    PGPASSWORD: obligatoire('PGPASSWORD'),
    JWT_EMETTEUR: lire('JWT_EMETTEUR') ?? 'mozart-auth',
    JWT_AUDIENCE: lire('JWT_AUDIENCE') ?? 'mozart',
    JWT_DUREE_S: entier('JWT_DUREE_S', 3600, 86_400),
    ENSEIGNANT_EMAIL: obligatoire('ENSEIGNANT_EMAIL'),
    ENSEIGNANT_MOT_DE_PASSE: obligatoire('ENSEIGNANT_MOT_DE_PASSE'),
  };

  const { ENSEIGNANT_EMAIL: email, ENSEIGNANT_MOT_DE_PASSE: motDePasse } =
    configuration;
  if (email && (!ADRESSE.test(email) || email.length > LONGUEUR_MAX_ADRESSE)) {
    problemes.push('ENSEIGNANT_EMAIL : adresse électronique invalide');
  }
  if (motDePasse && (motDePasse.length < 8 || motDePasse.length > 128)) {
    problemes.push('ENSEIGNANT_MOT_DE_PASSE : de 8 à 128 caractères attendus');
  }

  if (problemes.length > 0) {
    throw new Error(
      `Configuration invalide (voir apps/auth/.env.exemple). ${problemes.join(' ; ')}.`,
    );
  }
  return configuration;
}
