export type NomService = 'auth' | 'catalogue' | 'contenu' | 'requetes';

/**
 * « connecte » : un jeton valide est exigé. Le rôle enseignant, et donc le 403, est vérifié
 * par le service.
 */
export type Acces = 'public' | 'connecte';

export interface Route {
  methode: 'GET' | 'POST' | 'PUT';
  chemin: string;
  service: NomService;
  acces: Acces;
}

/** Les routes publiques de docs/contrats/api.md, dans le même ordre. Rien d'autre n'est relayé. */
export const ROUTES: readonly Route[] = [
  route('POST', '/api/v1/auth/inscription', 'auth', 'public'),
  route('POST', '/api/v1/auth/connexion', 'auth', 'public'),
  route('GET', '/api/v1/auth/moi', 'auth', 'connecte'),
  route('GET', '/api/v1/livres', 'catalogue', 'public'),
  route('GET', '/api/v1/livres/{id}', 'catalogue', 'public'),
  route('POST', '/api/v1/livres', 'catalogue', 'connecte'),
  route('PUT', '/api/v1/livres/{id}/contenu', 'contenu', 'connecte'),
  route('GET', '/api/v1/livres/{id}/chapitres', 'contenu', 'public'),
  route('GET', '/api/v1/livres/{id}/chapitres/{numero}', 'contenu', 'connecte'),
  route('GET', '/api/v1/resultats/{resultatId}', 'contenu', 'connecte'),
  route('GET', '/api/v1/medias/{mediaId}', 'contenu', 'connecte'),
  route('POST', '/api/v1/requetes', 'requetes', 'connecte'),
  route('GET', '/api/v1/requetes', 'requetes', 'connecte'),
  route('GET', '/api/v1/requetes/{id}', 'requetes', 'connecte'),
];

function route(
  methode: Route['methode'],
  chemin: string,
  service: NomService,
  acces: Acces,
): Route {
  return { methode, chemin, service, acces };
}

/**
 * Un paramètre de chemin n'a que des lettres, chiffres, « - » et « _ » : ni point, ni barre,
 * ni caractère encodé. L'adresse reconnue ici ne peut donc pas en désigner une autre pour le
 * service, qui reçoit exactement la même.
 */
const MOTIFS = ROUTES.map((r) => ({
  route: r,
  motif: new RegExp(`^${r.chemin.replace(/\{\w+\}/g, '[A-Za-z0-9_-]+')}$`),
}));

/** Route du contrat pour cette méthode et ce chemin brut, sans paramètres d'adresse. */
export const trouverRoute = (
  methode: string,
  chemin: string,
): Route | undefined =>
  MOTIFS.find((m) => m.route.methode === methode && m.motif.test(chemin))
    ?.route;
