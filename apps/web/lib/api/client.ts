// Client de la passerelle, pour le serveur Next.js seulement : une fonction par route.
// Les pages n'appellent que ces fonctions. Le navigateur ne parle jamais à la passerelle.
import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { appelerJson, type EntreeJournal } from "@/lib/api/http";
import type { Chapitre, ChapitreTexte, CriteresLivres, Livre, Page } from "@/lib/api/types";
import { estChapitre, estChapitreTexteDe, estListe, estLivre, estPage } from "@/lib/api/validation";

/** Adresse de la passerelle ; variable serveur, jamais préfixée par NEXT_PUBLIC_. */
const GATEWAY_URL = process.env.GATEWAY_URL ?? "http://localhost:8080";

export interface OptionsClient {
  /** x-request-id reçu, à propager ; un nouveau est créé sinon. */
  requestId?: string;
}

/** Cookie de session, posé par la connexion (F3) ; le navigateur ne voit jamais le jeton. */
const COOKIE_SESSION = "mozart_session";

/** Une ligne JSON par appel, avec son x-request-id et sa durée. */
function journaliser(entree: EntreeJournal) {
  const ligne = JSON.stringify({ service: "web", appel: "passerelle", ...entree });
  if (entree.niveau === "erreur") console.error(ligne);
  else console.info(ligne);
}

const estPageDeLivres = (donnees: unknown): donnees is Page<Livre> => estPage(donnees, estLivre);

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

  const { donnees } = await appelerJson({
    base: GATEWAY_URL,
    chemin: "/api/v1/livres",
    parametres,
    requestId: options.requestId,
    valider: estPageDeLivres,
    journal: journaliser,
  });
  return donnees;
}

const estListeChapitres = (donnees: unknown): donnees is Chapitre[] =>
  estListe(donnees, estChapitre);

// Les fonctions de lecture d'une fiche sont mémorisées le temps d'une requête (cache de
// React) : la page et generateMetadata les appellent toutes deux, pour un seul appel à la
// passerelle. Rien n'est gardé d'une requête à l'autre.

/** GET /api/v1/livres/{id} : un livre, quel que soit son statut ; ErreurApi « introuvable » sinon. */
export const lireLivre = cache(async (id: string): Promise<Livre> => {
  const { donnees } = await appelerJson({
    base: GATEWAY_URL,
    chemin: `/api/v1/livres/${encodeURIComponent(id)}`,
    valider: estLivre,
    journal: journaliser,
  });
  return donnees;
});

/** GET /api/v1/livres/{id}/chapitres : les chapitres, par numéro ; une liste vide pour un livre inconnu. */
export const listerChapitres = cache(async (id: string): Promise<Chapitre[]> => {
  const { donnees } = await appelerJson({
    base: GATEWAY_URL,
    chemin: `/api/v1/livres/${encodeURIComponent(id)}/chapitres`,
    valider: estListeChapitres,
    journal: journaliser,
  });
  return [...donnees].sort((a, b) => a.numero - b.numero);
});

/**
 * GET /api/v1/livres/{id}/chapitres/{numero} : le texte d'un chapitre, réservé aux
 * utilisateurs connectés. Envoie le jeton du cookie de session s'il existe ; sans lui, la
 * passerelle répond 401 (ErreurApi « non-connecte »). Un texte d'un autre livre ou d'un autre
 * chapitre que celui demandé est hors contrat (ErreurApi « reponse-invalide »).
 */
export const lireChapitre = cache(async (id: string, numero: number): Promise<ChapitreTexte> => {
  const jeton = (await cookies()).get(COOKIE_SESSION)?.value;
  const { donnees } = await appelerJson({
    base: GATEWAY_URL,
    chemin: `/api/v1/livres/${encodeURIComponent(id)}/chapitres/${numero}`,
    jeton,
    valider: estChapitreTexteDe(id, numero),
    journal: journaliser,
  });
  return donnees;
});
