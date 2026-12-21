// Le paramètre `suivant` : la page où revenir après la connexion ou l'inscription.
// Il vient de l'adresse, donc de n'importe qui : on n'accepte qu'un chemin interne au site,
// sinon l'accueil (protection contre la redirection ouverte). Module pur, testé.

/** Page de repli quand `suivant` manque ou n'est pas sûr. */
export const ACCUEIL = "/";

/** Longueur maximale acceptée : au-delà, c'est l'accueil. */
export const LONGUEUR_MAX_SUIVANT = 2048;

/** Origine fictive, pour vérifier qu'un chemin ne sort pas du site une fois analysé. */
const ORIGINE_TEST = "http://mozart.invalid";

/** Pages d'authentification : y revenir après la connexion n'aurait pas de sens. */
const PAGES_SESSION = ["/connexion", "/inscription"] as const;

// Caractères de contrôle et blancs : un navigateur retire tabulations et retours à la ligne
// d'une adresse, si bien que « /\t/exemple.com » deviendrait « //exemple.com ».
const CONTROLE_OU_BLANC = /[\u0000-\u0020\u007F-\u009F\u2028\u2029]/;

/**
 * Renvoie un chemin interne sûr (chemin, requête et ancre), ou l'accueil.
 * Accepté : un seul « / » au début, ni « // », ni « \ », ni protocole, ni caractère de
 * contrôle ou blanc, 2 048 caractères au plus, et la même origine une fois analysé.
 */
export function cheminSuivant(brut: unknown): string {
  if (typeof brut !== "string" || brut.length === 0 || brut.length > LONGUEUR_MAX_SUIVANT) {
    return ACCUEIL;
  }
  if (!brut.startsWith("/") || brut.startsWith("//")) return ACCUEIL;
  if (brut.includes("\\") || CONTROLE_OU_BLANC.test(brut)) return ACCUEIL;

  let url: URL;
  try {
    url = new URL(brut, ORIGINE_TEST);
  } catch {
    return ACCUEIL;
  }
  if (url.origin !== ORIGINE_TEST) return ACCUEIL;

  const chemin = `${url.pathname}${url.search}${url.hash}`;
  // Après normalisation (« /./ », « /../ »), le chemin doit rester simple lui aussi.
  if (!chemin.startsWith("/") || chemin.startsWith("//")) return ACCUEIL;
  if (estPageSession(url.pathname)) return ACCUEIL;
  return chemin;
}

/** Vrai pour /connexion et /inscription (et leurs sous-chemins). */
export function estPageSession(chemin: string): boolean {
  return PAGES_SESSION.some((page) => chemin === page || chemin.startsWith(`${page}/`));
}

/** Adresse d'une page de session qui garde `suivant` (omis quand il mène à l'accueil). */
function adresseSession(page: (typeof PAGES_SESSION)[number], suivant: string): string {
  const sur = cheminSuivant(suivant);
  if (sur === ACCUEIL) return page;
  return `${page}?${new URLSearchParams({ suivant: sur }).toString()}`;
}

/** Adresse de la connexion, qui ramène à `suivant` une fois connecté. */
export function adresseConnexion(suivant: string): string {
  return adresseSession("/connexion", suivant);
}

/** Adresse de l'inscription, qui ramène à `suivant` une fois le compte créé. */
export function adresseInscription(suivant: string): string {
  return adresseSession("/inscription", suivant);
}

/** Vrai si `suivant` mène à la lecture d'un chapitre (pour la phrase de contexte). */
export function meneALaLecture(suivant: string): boolean {
  return /^\/livres\/[^/?#]+\/lire\/[^/?#]+/.test(suivant);
}
