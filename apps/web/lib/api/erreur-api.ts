// Erreurs d'appel à la passerelle : une seule classe, ErreurApi, construite à partir d'une
// réponse Problem Details (RFC 9457) ou d'un échec réseau. Module pur, sans « server-only »,
// pour être testé par node --test ; seul lib/api/client.ts l'emploie côté serveur.
import type { ProblemDetails } from "./types.ts";

export type GenreErreur =
  | "requete-invalide" // 400
  | "non-connecte" // 401
  | "interdit" // 403
  | "introuvable" // 404
  | "conflit" // 409
  | "trop-volumineux" // 413
  | "plage-invalide" // 416
  | "trop-de-requetes" // 429
  | "passerelle" // 5xx, ou un autre statut inattendu
  | "delai" // pas de réponse dans le délai
  | "injoignable" // connexion impossible
  | "reponse-invalide"; // corps illisible ou hors contrat

const GENRES_PAR_STATUT: Readonly<Record<number, GenreErreur>> = {
  400: "requete-invalide",
  401: "non-connecte",
  403: "interdit",
  404: "introuvable",
  409: "conflit",
  413: "trop-volumineux",
  416: "plage-invalide",
  429: "trop-de-requetes",
};

/** Messages pour l'utilisateur : clairs, sans détail technique. */
const MESSAGES: Readonly<Record<GenreErreur, string>> = {
  "requete-invalide": "La demande n’a pas pu être comprise. Vérifiez les critères saisis.",
  "non-connecte": "Connectez-vous pour continuer.",
  interdit: "Vous n’avez pas accès à cette page.",
  introuvable: "Cette page n’existe pas ou n’est plus disponible.",
  conflit: "Cet élément existe déjà.",
  "trop-volumineux": "Le fichier dépasse la taille autorisée de 2 Mo.",
  "plage-invalide": "Cette partie du fichier audio n’existe pas.",
  "trop-de-requetes": "Trop de demandes en peu de temps. Patientez un instant, puis réessayez.",
  passerelle: "Le service rencontre un problème. Réessayez dans un instant.",
  delai: "Le service met trop de temps à répondre. Réessayez dans un instant.",
  injoignable: "Le service ne répond pas pour le moment. Réessayez dans un instant.",
  "reponse-invalide": "Le service a renvoyé une réponse inattendue. Réessayez dans un instant.",
};

/** Genres pour lesquels un nouvel essai, sans rien changer, a une chance d'aboutir. */
const REESSAYABLES: ReadonlySet<GenreErreur> = new Set<GenreErreur>([
  "trop-de-requetes",
  "passerelle",
  "delai",
  "injoignable",
  "reponse-invalide",
]);

export interface DonneesErreurApi {
  genre: GenreErreur;
  /** Statut HTTP, ou null si la passerelle n'a pas répondu. */
  statut: number | null;
  /** Détail technique (Problem Details ou cause), pour les journaux seulement. */
  detail: string | null;
  /** x-request-id de l'appel : la référence à donner à l'utilisateur. */
  requestId: string;
  cause?: unknown;
}

export class ErreurApi extends Error {
  readonly genre: GenreErreur;
  readonly statut: number | null;
  readonly detail: string | null;
  readonly requestId: string;

  constructor(donnees: DonneesErreurApi) {
    super(
      `${donnees.genre} (${donnees.statut ?? "sans réponse"})` +
        (donnees.detail ? ` : ${donnees.detail}` : ""),
      { cause: donnees.cause },
    );
    this.name = "ErreurApi";
    this.genre = donnees.genre;
    this.statut = donnees.statut;
    this.detail = donnees.detail;
    this.requestId = donnees.requestId;
  }

  /** Message à montrer à l'utilisateur. */
  get messageUtilisateur(): string {
    return MESSAGES[this.genre];
  }

  get reessayable(): boolean {
    return REESSAYABLES.has(this.genre);
  }
}

export function estErreurApi(valeur: unknown): valeur is ErreurApi {
  return valeur instanceof ErreurApi;
}

export function genreDuStatut(statut: number): GenreErreur {
  return GENRES_PAR_STATUT[statut] ?? "passerelle";
}

/** Lit un Problem Details en ne gardant que les champs du bon type. */
export function lireProblemDetails(corps: unknown): ProblemDetails | null {
  if (typeof corps !== "object" || corps === null || Array.isArray(corps)) return null;
  const source = corps as Record<string, unknown>;
  const probleme: ProblemDetails = {};
  for (const champ of ["type", "title", "detail", "instance"] as const) {
    if (typeof source[champ] === "string") probleme[champ] = source[champ];
  }
  if (typeof source.status === "number") probleme.status = source.status;
  return probleme;
}

/** Construit l'erreur d'une réponse HTTP qui n'est pas un succès. */
export async function erreurDepuisReponse(
  reponse: Response,
  requestId: string,
): Promise<ErreurApi> {
  let detail: string | null = null;
  const type = reponse.headers.get("content-type") ?? "";
  if (/json/i.test(type)) {
    try {
      const probleme = lireProblemDetails(await reponse.json());
      detail = probleme?.detail ?? probleme?.title ?? null;
    } catch {
      // Corps annoncé en JSON mais illisible : le statut suffit.
    }
  }
  return new ErreurApi({
    genre: genreDuStatut(reponse.status),
    statut: reponse.status,
    detail,
    requestId,
  });
}

/** Construit l'erreur d'un appel qui n'a pas obtenu de réponse exploitable. */
export function erreurDepuisEchec(cause: unknown, requestId: string): ErreurApi {
  if (estErreurApi(cause)) return cause;
  const nom = cause instanceof Error ? cause.name : "";
  if (nom === "TimeoutError" || nom === "AbortError") {
    return new ErreurApi({ genre: "delai", statut: null, detail: nom, requestId, cause });
  }
  if (cause instanceof SyntaxError) {
    return new ErreurApi({
      genre: "reponse-invalide",
      statut: null,
      detail: "corps JSON illisible",
      requestId,
      cause,
    });
  }
  const detail = cause instanceof Error ? cause.message : String(cause);
  return new ErreurApi({ genre: "injoignable", statut: null, detail, requestId, cause });
}
