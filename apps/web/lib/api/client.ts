// Client de la passerelle, pour le serveur Next.js seulement : une fonction par route.
// Les pages n'appellent que ces fonctions. Le navigateur ne parle jamais à la passerelle.
import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { appelerJson, type EntreeJournal } from "@/lib/api/http";
import type {
  Chapitre,
  ChapitreTexte,
  CorpsLivre,
  CorpsRequete,
  CriteresLivres,
  Import,
  Livre,
  Page,
  Requete,
  Resultat,
  Session,
  Utilisateur,
} from "@/lib/api/types";
import {
  estChapitre,
  estChapitreTexteDe,
  estImportDe,
  estListe,
  estLivre,
  estPage,
  estRequete,
  estResultatDe,
  estSession,
  estUtilisateur,
} from "@/lib/api/validation";
import { estErreurApi, type ErreurApi } from "@/lib/api/erreur-api";
import { NOM_COOKIE_SESSION } from "@/lib/session/protection";

/** Adresse de la passerelle ; variable serveur, jamais préfixée par NEXT_PUBLIC_. */
export const GATEWAY_URL = process.env.GATEWAY_URL ?? "http://localhost:8080";

export interface OptionsClient {
  /** x-request-id reçu, à propager ; un nouveau est créé sinon. */
  requestId?: string;
}

/** Jeton de la session, lu dans le cookie httpOnly ; il ne quitte jamais le serveur. */
async function jetonSession(): Promise<string | undefined> {
  return (await cookies()).get(NOM_COOKIE_SESSION)?.value || undefined;
}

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
  const jeton = await jetonSession();
  const { donnees } = await appelerJson({
    base: GATEWAY_URL,
    chemin: `/api/v1/livres/${encodeURIComponent(id)}/chapitres/${numero}`,
    jeton,
    valider: estChapitreTexteDe(id, numero),
    journal: journaliser,
  });
  return donnees;
});

// Authentification. Les identifiants partent dans le corps d'un POST, que le journal ne
// garde jamais ; le jeton de la Session ne sort pas du serveur (Server Action de connexion).

/** POST /api/v1/auth/inscription : crée un compte étudiant ; 400 ou 409 en ErreurApi. */
export async function inscrire(
  corps: { email: string; motDePasse: string; nom: string },
  options: OptionsClient = {},
): Promise<Utilisateur> {
  const { donnees } = await appelerJson({
    base: GATEWAY_URL,
    chemin: "/api/v1/auth/inscription",
    methode: "POST",
    corps,
    requestId: options.requestId,
    valider: estUtilisateur,
    journal: journaliser,
  });
  return donnees;
}

/** POST /api/v1/auth/connexion : la Session (jeton, durée, utilisateur) ; 400 ou 401 en ErreurApi. */
export async function connecter(
  corps: { email: string; motDePasse: string },
  options: OptionsClient = {},
): Promise<Session> {
  const { donnees } = await appelerJson({
    base: GATEWAY_URL,
    chemin: "/api/v1/auth/connexion",
    methode: "POST",
    corps,
    requestId: options.requestId,
    valider: estSession,
    journal: journaliser,
  });
  return donnees;
}

/** La session de la requête : l'utilisateur, ou pourquoi il n'y en a pas. */
export type EtatSession =
  | { connecte: true; utilisateur: Utilisateur }
  /** `erreur` : null sans cookie ; « non-connecte » pour un jeton refusé ; sinon une panne. */
  | { connecte: false; erreur: ErreurApi | null };

/**
 * GET /api/v1/auth/moi : la session, une fois par requête (cache de React). Le jeton n'est
 * jamais décodé ici : la passerelle seule en juge. Sans cookie, aucun appel. L'espace
 * enseignant (F5) distingue un jeton refusé d'une panne ; l'en-tête, lui, passe par
 * utilisateurCourant(). Les deux partagent le même appel.
 */
export const lireSession = cache(async (): Promise<EtatSession> => {
  const jeton = await jetonSession();
  if (!jeton) return { connecte: false, erreur: null };
  try {
    const { donnees } = await appelerJson({
      base: GATEWAY_URL,
      chemin: "/api/v1/auth/moi",
      jeton,
      valider: estUtilisateur,
      journal: journaliser,
    });
    return { connecte: true, utilisateur: donnees };
  } catch (erreur) {
    if (estErreurApi(erreur)) return { connecte: false, erreur };
    throw erreur;
  }
});

/**
 * L'utilisateur de la session, ou null : jeton refusé (401) ou passerelle en panne, et la
 * page reste affichée sans session (l'appel est journalisé par appelerJson).
 */
export const utilisateurCourant = cache(async (): Promise<Utilisateur | null> => {
  const session = await lireSession();
  return session.connecte ? session.utilisateur : null;
});

// Espace enseignant (F5). Réservé aux enseignants : la passerelle répond 401 sans jeton et
// 403 à un étudiant (ErreurApi « non-connecte », « interdit ») ; elle seule en juge.

/** POST /api/v1/livres : crée la fiche d'un livre, en brouillon ; 400, 401, 403 en ErreurApi. */
export async function creerLivre(corps: CorpsLivre, options: OptionsClient = {}): Promise<Livre> {
  const jeton = await jetonSession();
  const { donnees } = await appelerJson({
    base: GATEWAY_URL,
    chemin: "/api/v1/livres",
    methode: "POST",
    corps,
    jeton,
    requestId: options.requestId,
    valider: estLivre,
    journal: journaliser,
  });
  return donnees;
}

/**
 * PUT /api/v1/livres/{id}/contenu : importe le texte d'un livre, en multipart/form-data, dans
 * le champ « fichier ». Le content-type n'est pas fixé à la main : fetch pose celui du
 * FormData, avec sa frontière. Un nouvel import remplace l'ancien. 400 (texte refusé), 401,
 * 403 et 413 (plus de 2 Mo) en ErreurApi. Le fichier est vérifié avant l'appel par l'appelant.
 */
export async function importerContenu(
  livreId: string,
  fichier: Blob,
  nomFichier: string,
  options: OptionsClient = {},
): Promise<Import> {
  const jeton = await jetonSession();
  const formulaire = new FormData();
  formulaire.append("fichier", fichier, nomFichier);
  const { donnees } = await appelerJson({
    base: GATEWAY_URL,
    chemin: `/api/v1/livres/${encodeURIComponent(livreId)}/contenu`,
    methode: "PUT",
    formulaire,
    jeton,
    requestId: options.requestId,
    valider: estImportDe(livreId),
    journal: journaliser,
  });
  return donnees;
}

// Demandes (F4). Elles sont personnelles : le jeton du cookie accompagne chaque appel, et la
// passerelle répond 401 sans lui (ErreurApi « non-connecte »).

/**
 * POST /api/v1/requetes : demande le résumé ou l'audio d'un chapitre. La clé
 * d'idempotence, créée au rendu du formulaire, part dans l'en-tête Idempotency-Key : la même
 * clé renvoie la demande déjà enregistrée (200) au lieu d'en créer une autre (202).
 */
export async function creerRequete(
  corps: CorpsRequete,
  cle: string,
  options: OptionsClient = {},
): Promise<{ requete: Requete; statut: number }> {
  const jeton = await jetonSession();
  const { donnees, statut } = await appelerJson({
    base: GATEWAY_URL,
    chemin: "/api/v1/requetes",
    methode: "POST",
    corps,
    entetes: { "idempotency-key": cle },
    jeton,
    requestId: options.requestId,
    valider: estRequete,
    journal: journaliser,
  });
  return { requete: donnees, statut };
}

const estListeRequetes = (donnees: unknown): donnees is Requete[] => estListe(donnees, estRequete);

/** GET /api/v1/requetes : les 50 demandes les plus récentes de l'utilisateur. */
export async function listerRequetes(options: OptionsClient = {}): Promise<Requete[]> {
  const jeton = await jetonSession();
  const { donnees } = await appelerJson({
    base: GATEWAY_URL,
    chemin: "/api/v1/requetes",
    jeton,
    requestId: options.requestId,
    valider: estListeRequetes,
    journal: journaliser,
  });
  return donnees;
}

/**
 * GET /api/v1/resultats/{resultatId} : le résultat d'une demande terminée (le résumé, ou le
 * mediaId de l'audio). Relu à chaque rendu (cache: 'no-store', sans mémoire serveur) ; le
 * suivi de /demandes s'arrête dès qu'aucune demande n'est active, ce qui borne les lectures.
 * Le résultat doit être celui de cette demande, sinon « reponse-invalide ».
 */
export async function lireResultat(
  requete: Pick<Requete, "id" | "resultatId" | "livreId" | "chapitre" | "type">,
  options: OptionsClient = {},
): Promise<Resultat> {
  if (!requete.resultatId) throw new Error("lireResultat : demande sans resultatId");
  const jeton = await jetonSession();
  const { donnees } = await appelerJson({
    base: GATEWAY_URL,
    chemin: `/api/v1/resultats/${encodeURIComponent(requete.resultatId)}`,
    jeton,
    requestId: options.requestId,
    valider: estResultatDe(requete),
    journal: journaliser,
  });
  return donnees;
}
