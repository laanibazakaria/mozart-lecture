export const MOTEURS_AUDIO = ['espeak-ng', 'piper'] as const;
export type MoteurAudio = (typeof MOTEURS_AUDIO)[number];

/** Variables d'environnement du service, lues et validées une fois, au démarrage. */
export interface Configuration {
  /** Port des sondes de santé, seules routes HTTP du service. */
  PORT: number;
  /** Adresses « hôte:port » des brokers Kafka. */
  KAFKA_BROKERS: string[];
  /** Origine du service contenu, sans chemin ni barre finale. */
  CONTENU_URL: string;
  /** Attente au début de chaque traitement, en millisecondes. */
  DELAI_TRAITEMENT_MS: number;
  /** Longueur maximale du texte lu par la synthèse vocale, en caractères. */
  AUDIO_MAX_CARACTERES: number;
  /** Programme de synthèse vocale : piper (voix neuronale) ou espeak-ng (léger). */
  MOTEUR_AUDIO: MoteurAudio;
  /** Voix d'espeak-ng. Comme les deux réglages suivants, sans effet sur piper. */
  VOIX_AUDIO: string;
  /** Débit de la voix, en mots par minute. */
  VITESSE_AUDIO: number;
  /** Silence ajouté entre les mots, en centièmes de seconde. */
  PAUSE_MOTS_AUDIO: number;
  /** Nouveaux essais après une panne passagère, en plus du premier. */
  TENTATIVES_MAX: number;
}

const PORT_MAX = 65_535;
const DELAI_MAX_MS = 60_000;
/**
 * Environ 14 Mo de WAV avec la voix par défaut, 23 Mo avec la plus lente admise : contenu en
 * accepte 32.
 */
const CARACTERES_MAX = 5_000;
const VITESSE_MIN = 100;
const VITESSE_MAX = 300;
const PAUSE_MAX = 5;
/** Attentes de 1, 2, 4, 8 et 16 s : au-delà, une demande occuperait trop sa partition. */
const REPRISES_MAX = 5;
const BROKER = /^[\w.-]+:(\d{1,5})$/;
/**
 * « fr », « en-us », « fr+f3 »... Jamais de tiret au début, que le programme prendrait pour
 * une option, ni de barre, qui désignerait un fichier.
 */
const VOIX = /^[a-z]{2,3}(-[a-z0-9]{1,8}){0,3}(\+[a-z0-9]{1,16})?$/i;

/**
 * Lit la configuration ; lève une erreur qui énumère toutes les variables fautives. Aucune
 * n'est obligatoire : le service n'a pas de secret, et les valeurs par défaut conviennent
 * au développement local. Le message ne cite jamais une valeur.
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

  const entier = (
    nom: string,
    defaut: number,
    min: number,
    max: number,
  ): number => {
    const valeur = lire(nom);
    if (valeur === undefined) return defaut;
    // Chiffres seulement : Number() accepterait aussi « 1e3 » et « 0x10 ».
    const nombre = /^\d{1,9}$/.test(valeur) ? Number(valeur) : NaN;
    if (!(nombre >= min && nombre <= max)) {
      problemes.push(`${nom} : entier de ${min} à ${max} attendu`);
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

  // Les chemins du contrat s'ajoutent à cette adresse : seule l'origine est admise.
  const origine = (nom: string, defaut: string): string => {
    const url = URL.parse(lire(nom) ?? defaut);
    if (
      url &&
      /^https?:$/.test(url.protocol) &&
      url.href === `${url.origin}/`
    ) {
      return url.origin;
    }
    problemes.push(
      `${nom} : origine http ou https attendue, sans chemin ni identifiant`,
    );
    return defaut;
  };

  const voix = (nom: string, defaut: string): string => {
    const valeur = lire(nom) ?? defaut;
    if (!VOIX.test(valeur)) {
      problemes.push(`${nom} : voix d'espeak-ng attendue, comme fr ou en-us`);
    }
    return valeur;
  };

  const moteur = (nom: string, defaut: MoteurAudio): MoteurAudio => {
    const valeur = lire(nom) ?? defaut;
    const connu = MOTEURS_AUDIO.find((m) => m === valeur);
    if (connu === undefined) {
      problemes.push(`${nom} : ${MOTEURS_AUDIO.join(' ou ')} attendu`);
    }
    return connu ?? defaut;
  };

  const configuration: Configuration = {
    PORT: entier('PORT', 3105, 1, PORT_MAX),
    KAFKA_BROKERS: brokers('KAFKA_BROKERS', 'localhost:9094'),
    CONTENU_URL: origine('CONTENU_URL', 'http://localhost:3103'),
    DELAI_TRAITEMENT_MS: entier('DELAI_TRAITEMENT_MS', 2000, 0, DELAI_MAX_MS),
    AUDIO_MAX_CARACTERES: entier(
      'AUDIO_MAX_CARACTERES',
      1500,
      1,
      CARACTERES_MAX,
    ),
    MOTEUR_AUDIO: moteur('MOTEUR_AUDIO', 'espeak-ng'),
    VOIX_AUDIO: voix('VOIX_AUDIO', 'fr'),
    VITESSE_AUDIO: entier('VITESSE_AUDIO', 140, VITESSE_MIN, VITESSE_MAX),
    PAUSE_MOTS_AUDIO: entier('PAUSE_MOTS_AUDIO', 3, 0, PAUSE_MAX),
    TENTATIVES_MAX: entier('TENTATIVES_MAX', 3, 1, REPRISES_MAX),
  };

  if (problemes.length > 0) {
    throw new Error(
      `Configuration invalide (voir apps/traitement/.env.exemple). ${problemes.join(' ; ')}.`,
    );
  }
  return configuration;
}

const estPort = (nombre: number): boolean =>
  Number.isInteger(nombre) && nombre >= 1 && nombre <= PORT_MAX;
