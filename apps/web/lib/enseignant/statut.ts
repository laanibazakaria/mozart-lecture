// Statut d'un livre et dates de sa fiche, pour l'espace enseignant (F5). Module pur, testé.
import type { Livre, StatutLivre } from "../api/types.ts";
import { FUSEAU } from "../demandes/statut.ts";

/** Le mot écrit dans le tampon : le statut se lit sans la couleur (section 15 de la charte). */
export const LIBELLES_STATUT_LIVRE: Readonly<Record<StatutLivre, string>> = {
  brouillon: "Brouillon",
  disponible: "Disponible",
};

const ESPACE_INSECABLE = "\u00a0";

/**
 * Date d'une fiche, dans le fuseau de l'école (comme le registre des demandes) :
 * « 21 déc. 2026, 23 h 58 ». null pour une date illisible.
 */
export function dateLivre(iso: string, fuseau: string = FUSEAU): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const parties = new Intl.DateTimeFormat("fr-FR", {
    timeZone: fuseau,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const valeur = (type: Intl.DateTimeFormatPartTypes) => parties.find((p) => p.type === type)?.value ?? "";
  const s = ESPACE_INSECABLE;
  return `${valeur("day")}${s}${valeur("month")}${s}${valeur("year")}, ${valeur("hour")}${s}h${s}${valeur("minute")}`;
}

/** La fiche a-t-elle été modifiée après sa création (un import, par exemple) ? */
export function aEteModifie(livre: Pick<Livre, "creeLe" | "majLe">): boolean {
  const cree = Date.parse(livre.creeLe);
  const maj = Date.parse(livre.majLe);
  return Number.isFinite(cree) && Number.isFinite(maj) && maj > cree;
}

/** Lit `?cree=1` : la fiche vient d'être créée. */
export function lireCree(brut: string | string[] | undefined): boolean {
  return brut === "1";
}
