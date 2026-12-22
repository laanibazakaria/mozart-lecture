// Transport vers la passerelle : un appel GET, POST ou PUT qui renvoie du JSON, avec délai,
// x-request-id et journal. Le corps part en JSON, ou en multipart/form-data (import d'un
// texte, F5). Le journal ne garde jamais le corps envoyé ni le jeton.
// Module pur (sans « server-only »), testé par node --test contre un serveur local ; les
// pages n'y touchent pas : elles passent par lib/api/client.ts.
import { ErreurApi, erreurDepuisEchec, erreurDepuisReponse } from "./erreur-api.ts";

/** Délai maximal d'un appel, réponse lue comprise. */
export const DELAI_APPEL_MS = 5000;

/** Même règle que la passerelle : 128 caractères au plus, lettres, chiffres, - et _. */
const IDENTIFIANT_REQUETE = /^[A-Za-z0-9_-]{1,128}$/;

export function estIdentifiantRequete(valeur: string | null | undefined): valeur is string {
  return typeof valeur === "string" && IDENTIFIANT_REQUETE.test(valeur);
}

/**
 * Niveau de journal d'un appel en échec. Une réponse 4xx est une issue prévue du contrat
 * (livre inconnu, connexion requise…) : « info ». Restent en « erreur » ce qui signale une
 * panne : 5xx, délai dépassé, passerelle injoignable, réponse hors contrat.
 */
export function niveauEchec(erreur: ErreurApi): EntreeJournal["niveau"] {
  const statut = erreur.statut;
  return statut !== null && statut >= 400 && statut < 500 ? "info" : "erreur";
}

export type Methode = "GET" | "POST" | "PUT";

export interface EntreeJournal {
  niveau: "info" | "erreur";
  requestId: string;
  methode: Methode;
  chemin: string;
  statut: number | null;
  dureeMs: number;
  genre?: string;
}

export interface OptionsAppel<T> {
  /** Adresse de la passerelle, par exemple http://localhost:8080. */
  base: string;
  /** Chemin de la route, par exemple /api/v1/livres. */
  chemin: string;
  /** GET par défaut. */
  methode?: Methode;
  /** Corps JSON d'un POST (identifiants compris) : envoyé, jamais journalisé. */
  corps?: unknown;
  /**
   * Corps multipart/form-data (import d'un texte, F5), exclusif de `corps` : envoyé, jamais
   * journalisé. Le content-type n'est pas fixé ici : fetch le pose, avec sa frontière.
   */
  formulaire?: FormData;
  parametres?: URLSearchParams;
  /** x-request-id à propager ; un nouveau est créé s'il manque ou s'il est invalide. */
  requestId?: string;
  /** Jeton de session, lu dans le cookie par l'appelant (à partir de F3). */
  jeton?: string;
  /** En-têtes propres à la route (Idempotency-Key d'une demande, F4) : envoyés, jamais journalisés. */
  entetes?: Readonly<Record<string, string>>;
  delaiMs?: number;
  /** Vérifie que le corps a la forme du contrat ; sinon, ErreurApi « reponse-invalide ». */
  valider: (donnees: unknown) => donnees is T;
  journal?: (entree: EntreeJournal) => void;
}

export interface ReponseJson<T> {
  donnees: T;
  statut: number;
  requestId: string;
}

/**
 * Appelle la passerelle et renvoie le corps JSON d'une réponse 2xx.
 * Lève une ErreurApi pour toute autre issue : statut d'erreur, délai dépassé, passerelle
 * injoignable, corps illisible ou hors contrat. Une seule ligne de journal par appel.
 */
export async function appelerJson<T>(options: OptionsAppel<T>): Promise<ReponseJson<T>> {
  const requestId = estIdentifiantRequete(options.requestId)
    ? options.requestId
    : crypto.randomUUID();
  const url = new URL(options.chemin, options.base);
  if (options.parametres) url.search = options.parametres.toString();

  const entetes = new Headers({ accept: "application/json", "x-request-id": requestId });
  for (const [nom, valeur] of Object.entries(options.entetes ?? {})) entetes.set(nom, valeur);
  if (options.jeton) entetes.set("authorization", `Bearer ${options.jeton}`);
  const methode = options.methode ?? "GET";
  if (options.corps !== undefined && options.formulaire !== undefined) {
    throw new TypeError("appelerJson : corps et formulaire sont exclusifs");
  }
  const corps = options.formulaire ?? (options.corps === undefined ? undefined : JSON.stringify(options.corps));
  if (typeof corps === "string") entetes.set("content-type", "application/json");

  const debut = performance.now();
  let statut: number | null = null;
  let idReponse = requestId;
  const journaliser = (niveau: EntreeJournal["niveau"], genre?: string) =>
    options.journal?.({
      niveau,
      requestId: idReponse,
      methode,
      chemin: url.pathname,
      statut,
      dureeMs: Math.round(performance.now() - debut),
      ...(genre ? { genre } : {}),
    });

  try {
    const reponse = await fetch(url, {
      method: methode,
      headers: entetes,
      body: corps,
      cache: "no-store",
      signal: AbortSignal.timeout(options.delaiMs ?? DELAI_APPEL_MS),
    });
    statut = reponse.status;
    // La passerelle peut remplacer notre identifiant : on garde celui qu'elle renvoie.
    const renvoye = reponse.headers.get("x-request-id");
    if (estIdentifiantRequete(renvoye)) idReponse = renvoye;
    if (!reponse.ok) throw await erreurDepuisReponse(reponse, idReponse);
    const donnees: unknown = await reponse.json();
    if (!options.valider(donnees)) {
      throw new ErreurApi({
        genre: "reponse-invalide",
        statut,
        detail: "réponse hors contrat",
        requestId: idReponse,
      });
    }
    journaliser("info");
    return { donnees, statut, requestId: idReponse };
  } catch (cause) {
    const erreur = erreurDepuisEchec(cause, idReponse);
    journaliser(niveauEchec(erreur), erreur.genre);
    throw erreur;
  }
}
