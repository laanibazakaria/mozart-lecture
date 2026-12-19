// Client de la passerelle, pour le serveur Next.js seulement : une fonction par route.
// Les pages n'appellent que ces fonctions. Le navigateur ne parle jamais à la passerelle.
import "server-only";

import { ErreurApi } from "@/lib/api/erreur-api";
import { appelerJson, type EntreeJournal } from "@/lib/api/http";
import type { CriteresLivres, Livre, Page } from "@/lib/api/types";
import { estLivre, estPage } from "@/lib/api/validation";

/** Adresse de la passerelle ; variable serveur, jamais préfixée par NEXT_PUBLIC_. */
const GATEWAY_URL = process.env.GATEWAY_URL ?? "http://localhost:8080";

export interface OptionsClient {
  /** x-request-id reçu, à propager ; un nouveau est créé sinon. */
  requestId?: string;
}

/** Une ligne JSON par appel, avec son x-request-id. */
function journaliser(entree: EntreeJournal) {
  const ligne = JSON.stringify({ service: "web", appel: "passerelle", ...entree });
  if (entree.niveau === "erreur") console.error(ligne);
  else console.info(ligne);
}

/** GET /api/v1/livres : livres disponibles, triés par titre, page par page. */
export async function listerLivres(
  criteres: CriteresLivres,
  options: OptionsClient = {},
): Promise<Page<Livre>> {
  const parametres = new URLSearchParams();
  const q = criteres.q?.trim();
  if (q) parametres.set("q", q);
  if (criteres.langue) parametres.set("langue", criteres.langue);
  if (criteres.page !== undefined) parametres.set("page", String(criteres.page));
  if (criteres.taille !== undefined) parametres.set("taille", String(criteres.taille));

  const { donnees, requestId } = await appelerJson({
    base: GATEWAY_URL,
    chemin: "/api/v1/livres",
    parametres,
    requestId: options.requestId,
    journal: journaliser,
  });
  if (!estPage(donnees, estLivre)) {
    const erreur = new ErreurApi({
      genre: "reponse-invalide",
      statut: 200,
      detail: "page de livres hors contrat",
      requestId,
    });
    journaliser({
      niveau: "erreur",
      requestId,
      methode: "GET",
      chemin: "/api/v1/livres",
      statut: 200,
      dureeMs: 0,
      genre: erreur.genre,
    });
    throw erreur;
  }
  return donnees;
}
