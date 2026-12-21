// Relais de l'audio vers la passerelle (F4) : GET /api/v1/medias/{mediaId}. Module pur,
// sans « server-only », testé par node --test contre un serveur local ; seule la route
// app/medias/[id]/route.ts l'emploie. Le corps passe **en flux** : il n'est jamais lu en
// mémoire. Comme le décrit le skill : l'en-tête Range et le jeton du cookie vont à la
// passerelle ; le statut (200, 206, 416…) et les en-têtes content-type, content-length,
// content-range et accept-ranges reviennent tels quels.
import { estIdMongo } from "../api/validation.ts";
import { DELAI_APPEL_MS, estIdentifiantRequete } from "../api/http.ts";

/** En-têtes de la réponse de la passerelle renvoyés au navigateur, et eux seuls. */
export const ENTETES_RELAYES = ["content-type", "content-length", "content-range", "accept-ranges"] as const;

/** Une plage d'octets reçue du navigateur, transmise si elle a la forme « bytes=… ». */
const PLAGE = /^bytes=[\d\s,-]{1,200}$/;

export interface EntreeJournalMedia {
  niveau: "info" | "erreur";
  requestId: string;
  methode: "GET";
  chemin: string;
  plage: string | null;
  statut: number | null;
  /** Durée jusqu'aux en-têtes de la passerelle : le flux continue ensuite. */
  dureeMs: number;
  genre?: string;
}

export interface OptionsRelais {
  base: string;
  mediaId: string;
  jeton: string | undefined;
  /** En-tête Range du navigateur, s'il existe. */
  plage: string | null;
  requestId?: string | null;
  /** Signal de la requête du navigateur : un saut dans l'audio annule l'ancien flux. */
  signal?: AbortSignal;
  /** Délai d'attente des en-têtes seulement ; il est levé dès qu'ils arrivent. */
  delaiMs?: number;
  journal?: (entree: EntreeJournalMedia) => void;
}

/** Réponse d'erreur au format Problem Details (RFC 9457), propre à la route web. */
export function probleme(statut: number, titre: string, detail: string, instance: string, requestId: string): Response {
  return new Response(JSON.stringify({ type: "about:blank", title: titre, status: statut, detail, instance }), {
    status: statut,
    headers: { "content-type": "application/problem+json; charset=utf-8", "x-request-id": requestId },
  });
}

/** Les seuls en-têtes renvoyés au navigateur, avec le x-request-id de l'appel. */
export function entetesRelayes(source: Headers, requestId: string): Headers {
  const entetes = new Headers({ "x-request-id": requestId });
  for (const nom of ENTETES_RELAYES) {
    const valeur = source.get(nom);
    if (valeur !== null) entetes.set(nom, valeur);
  }
  return entetes;
}

export async function relayerMedia(options: OptionsRelais): Promise<Response> {
  const requestId = estIdentifiantRequete(options.requestId) ? options.requestId : crypto.randomUUID();
  const chemin = `/api/v1/medias/${options.mediaId}`;
  const plage = options.plage !== null && PLAGE.test(options.plage) ? options.plage : null;
  const debut = performance.now();
  const journaliser = (niveau: EntreeJournalMedia["niveau"], statut: number | null, genre?: string) =>
    options.journal?.({
      niveau,
      requestId,
      methode: "GET",
      chemin: "/api/v1/medias/{mediaId}",
      plage,
      statut,
      dureeMs: Math.round(performance.now() - debut),
      ...(genre ? { genre } : {}),
    });

  // Identifiant mal formé : 404, sans appel (comme un média inconnu).
  if (!estIdMongo(options.mediaId)) {
    journaliser("info", 404, "introuvable");
    return probleme(404, "Ressource introuvable", "Aucun média à cette adresse.", "/medias", requestId);
  }
  // Sans session : 401, sans appel.
  if (!options.jeton) {
    journaliser("info", 401, "non-connecte");
    return probleme(401, "Authentification requise", "Connectez-vous pour écouter ce chapitre.", "/medias", requestId);
  }

  const delai = new AbortController();
  const minuterie = setTimeout(() => delai.abort(new DOMException("délai dépassé", "TimeoutError")), options.delaiMs ?? DELAI_APPEL_MS);
  const signal = options.signal ? AbortSignal.any([options.signal, delai.signal]) : delai.signal;
  const entetes = new Headers({ "x-request-id": requestId, authorization: `Bearer ${options.jeton}` });
  if (plage) entetes.set("range", plage);

  let amont: Response;
  try {
    amont = await fetch(new URL(chemin, options.base), { headers: entetes, cache: "no-store", signal });
  } catch (cause) {
    clearTimeout(minuterie);
    const nom = cause instanceof Error ? cause.name : "";
    if (options.signal?.aborted) {
      // Le navigateur a renoncé (saut dans l'audio) : rien à signaler.
      journaliser("info", null, "abandon");
      return new Response(null, { status: 499, headers: { "x-request-id": requestId } });
    }
    const delaiDepasse = nom === "TimeoutError" || nom === "AbortError";
    journaliser("erreur", null, delaiDepasse ? "delai" : "injoignable");
    return delaiDepasse
      ? probleme(504, "Délai dépassé", "Le service audio tarde à répondre.", "/medias", requestId)
      : probleme(502, "Service injoignable", "Le service audio ne répond pas.", "/medias", requestId);
  }
  // En-têtes arrivés : le délai est levé, le flux peut durer le temps de l'écoute.
  clearTimeout(minuterie);

  const renvoye = amont.headers.get("x-request-id");
  const reference = estIdentifiantRequete(renvoye) ? renvoye : requestId;
  journaliser(amont.status >= 500 ? "erreur" : "info", amont.status);
  return new Response(amont.body, { status: amont.status, headers: entetesRelayes(amont.headers, reference) });
}
