/** Variables d'environnement du service, lues et validées une fois, au démarrage. */
export interface Configuration {
  PORT: number;
  AUTH_URL: string;
  CATALOGUE_URL: string;
  CONTENU_URL: string;
  REQUETES_URL: string;
  JWKS_URL: string;
  JWT_EMETTEUR: string;
  JWT_AUDIENCE: string;
  LIMITE_REQUETES_PAR_MINUTE: number;
  DELAI_SERVICE_MS: number;
}

/**
 * Lit la configuration ; lève une erreur qui énumère toutes les variables fautives.
 * Aucune n'est obligatoire : la passerelle n'a pas de secret, et les valeurs par défaut
 * conviennent au développement local. Le message ne cite jamais une valeur.
 */
export function lireConfiguration(env: Record<string, unknown>): Configuration {
  const problemes: string[] = [];

  // Une variable vide compte comme absente.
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

  const adresse = (nom: string, defaut: string): URL => {
    const url = URL.parse(lire(nom) ?? defaut);
    if (url && /^https?:$/.test(url.protocol)) return url;
    problemes.push(`${nom} : adresse http ou https attendue`);
    return new URL(defaut);
  };

  // Un chemin s'ajouterait à celui de chaque requête relayée : seule l'origine est admise.
  const origine = (nom: string, defaut: string): string => {
    const url = adresse(nom, defaut);
    if (url.href !== `${url.origin}/`) {
      problemes.push(`${nom} : origine seule attendue, sans chemin`);
    }
    return url.origin;
  };

  const configuration: Configuration = {
    PORT: entier('PORT', 8080, 65_535),
    AUTH_URL: origine('AUTH_URL', 'http://localhost:3101'),
    CATALOGUE_URL: origine('CATALOGUE_URL', 'http://localhost:3102'),
    CONTENU_URL: origine('CONTENU_URL', 'http://localhost:3103'),
    REQUETES_URL: origine('REQUETES_URL', 'http://localhost:3104'),
    JWKS_URL: adresse('JWKS_URL', 'http://localhost:3101/.well-known/jwks.json')
      .href,
    JWT_EMETTEUR: lire('JWT_EMETTEUR') ?? 'mozart-auth',
    JWT_AUDIENCE: lire('JWT_AUDIENCE') ?? 'mozart',
    LIMITE_REQUETES_PAR_MINUTE: entier(
      'LIMITE_REQUETES_PAR_MINUTE',
      300,
      1_000_000,
    ),
    DELAI_SERVICE_MS: entier('DELAI_SERVICE_MS', 10_000, 600_000),
  };

  if (problemes.length > 0) {
    throw new Error(
      `Configuration invalide (voir apps/gateway/.env.exemple). ${problemes.join(' ; ')}.`,
    );
  }
  return configuration;
}
