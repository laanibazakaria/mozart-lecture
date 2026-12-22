// Paramètres d'URL du catalogue (« / ») : lecture tolérante, puis forme canonique.
// Une URL qui n'est pas canonique est redirigée vers sa forme canonique, pour qu'une même
// recherche n'ait qu'une adresse. Module pur, testé par node --test.
import { estCodeLangue } from "../langues.ts";
import { typographier } from "../typographie.ts";

/** Longueur maximale de la recherche, en caractères. */
export const LONGUEUR_MAX_RECHERCHE = 100;
/** Limite de la page demandée (la passerelle simulée refuse au-delà de 100 000). */
export const PAGE_MAX = 100_000;

/** searchParams d'une page Next.js, une fois attendus. */
export type ParametresRecus = Record<string, string | string[] | undefined>;

export interface CriteresCatalogue {
  /** Recherche dans le titre et l'auteur, ou null. */
  q: string | null;
  /** Code de langue ISO 639-1, ou null pour toutes les langues. */
  langue: string | null;
  page: number;
}

const premiere = (valeur: string | string[] | undefined): string | undefined =>
  Array.isArray(valeur) ? valeur[0] : valeur;

function lireRecherche(valeur: string | undefined): string | null {
  if (valeur === undefined) return null;
  const texte = [...valeur.normalize("NFC").replace(/\s+/gu, " ").trim()]
    .slice(0, LONGUEUR_MAX_RECHERCHE)
    .join("")
    .trim();
  return texte === "" ? null : texte;
}

function lireLangue(valeur: string | undefined): string | null {
  const code = valeur?.trim().toLowerCase();
  return estCodeLangue(code) ? code : null;
}

function lirePage(valeur: string | undefined): number {
  const texte = valeur?.trim() ?? "";
  if (!/^\d{1,6}$/.test(texte)) return 1;
  const page = Number(texte);
  return page >= 1 && page <= PAGE_MAX ? page : 1;
}

/** Critères lus dans l'URL ; toute valeur invalide est remplacée par sa valeur par défaut. */
export function lireCriteres(parametres: ParametresRecus): CriteresCatalogue {
  return {
    q: lireRecherche(premiere(parametres.q)),
    langue: lireLangue(premiere(parametres.langue)),
    page: lirePage(premiere(parametres.page)),
  };
}

/** Chaîne de requête canonique : q, langue, page, dans cet ordre ; page 1 omise. */
export function chaineCanonique(criteres: Partial<CriteresCatalogue>): string {
  const sortie = new URLSearchParams();
  if (criteres.q) sortie.set("q", criteres.q);
  if (criteres.langue) sortie.set("langue", criteres.langue);
  if (criteres.page && criteres.page > 1) sortie.set("page", String(criteres.page));
  return sortie.toString();
}

/** Adresse du catalogue pour ces critères : « / » ou « /?q=… ». */
export function urlCatalogue(criteres: Partial<CriteresCatalogue>): string {
  const chaine = chaineCanonique(criteres);
  return chaine ? `/?${chaine}` : "/";
}

/** Chaîne de requête reçue, réencodée de la même façon pour la comparer. */
function chaineRecue(parametres: ParametresRecus): string {
  const recue = new URLSearchParams();
  for (const [nom, valeur] of Object.entries(parametres)) {
    for (const v of Array.isArray(valeur) ? valeur : [valeur]) {
      if (v !== undefined) recue.append(nom, v);
    }
  }
  return recue.toString();
}

/**
 * Adresse canonique si l'URL reçue ne l'est pas (paramètre inconnu, doublon, langue en
 * capitales, page invalide ou égale à 1, espaces superflus…), sinon null.
 */
export function redirectionCanonique(parametres: ParametresRecus): string | null {
  const criteres = lireCriteres(parametres);
  return chaineRecue(parametres) === chaineCanonique(criteres) ? null : urlCatalogue(criteres);
}

/** Paramètres d'une adresse, sous la forme des searchParams d'une page (doublons en tableau). */
export function parametresDe(recherche: URLSearchParams): ParametresRecus {
  const parametres: Record<string, string | string[]> = {};
  for (const [nom, valeur] of recherche) {
    const deja = parametres[nom];
    parametres[nom] = deja === undefined ? valeur : [...(Array.isArray(deja) ? deja : [deja]), valeur];
  }
  return parametres;
}

/**
 * Décision de proxy.ts pour le catalogue (F6) : l'adresse canonique si « / » est demandée
 * sous une autre forme, sinon null. Jugée avant la page, elle garde un vrai 307 : dans la
 * page, sous le loading.tsx, la redirection partirait après le début du flux.
 */
export function redirectionCatalogue(chemin: string, recherche: URLSearchParams): string | null {
  return chemin === "/" ? redirectionCanonique(parametresDe(recherche)) : null;
}

/**
 * Titre du document du catalogue (F6) : « Catalogue », ou « « phare » · Catalogue » pendant
 * une recherche, pour que l'historique et les onglets distinguent deux recherches. Le gabarit
 * du layout ajoute « · MOZART Lecture ».
 */
export function titreCatalogue(criteres: CriteresCatalogue): string {
  return criteres.q === null ? "Catalogue" : typographier(`« ${criteres.q} » · Catalogue`);
}
