// Demandes : libellés, demandes actives, annonces des changements de statut, date d'une
// entrée du registre. Module pur, testé par node --test.
import type { Requete, StatutRequete, TypeRequete } from "../api/types.ts";
import { estUuid } from "../api/validation.ts";

/** Mot du badge de statut (section 14 de la charte). */
export const LIBELLES_STATUT: Readonly<Record<StatutRequete, string>> = {
  en_attente: "En attente",
  en_cours: "En cours",
  termine: "Terminée",
  echec: "Échec",
};

/** Le statut dans une phrase : « Demande de résumé … : terminée. » */
const STATUT_EN_PHRASE: Readonly<Record<StatutRequete, string>> = {
  en_attente: "en attente",
  en_cours: "en cours",
  termine: "terminée",
  echec: "en échec",
};

export const LIBELLES_TYPE: Readonly<Record<TypeRequete, string>> = {
  RESUME: "Résumé",
  AUDIO: "Version audio",
};

const TYPE_EN_PHRASE: Readonly<Record<TypeRequete, string>> = {
  RESUME: "résumé",
  AUDIO: "version audio",
};

/** Une demande active avance encore : la page se rafraîchit tant qu'il en reste une. */
export function estActive(statut: StatutRequete): boolean {
  return statut === "en_attente" || statut === "en_cours";
}

export function aDesDemandesActives(requetes: readonly Pick<Requete, "statut">[]): boolean {
  return requetes.some((r) => estActive(r.statut));
}

/** Les livres des demandes, chacun une fois, dans l'ordre de la liste (identifiants en minuscules). */
export function idsLivres(requetes: readonly Pick<Requete, "livreId">[]): string[] {
  return [...new Set(requetes.map((r) => r.livreId.toLowerCase()))];
}

/** Plus récente d'abord : l'ordre du contrat, gardé tel quel à date égale (tri stable). */
export function triees<T extends Pick<Requete, "creeLe">>(requetes: readonly T[]): T[] {
  const instant = (r: T) => {
    const t = Date.parse(r.creeLe);
    return Number.isNaN(t) ? -Infinity : t;
  };
  return [...requetes].sort((a, b) => instant(b) - instant(a));
}

/** Paramètre `nouvelle` de /demandes : l'identifiant de la demande envoyée, ou null. */
export function lireNouvelle(valeur: string | string[] | undefined): string | null {
  return typeof valeur === "string" && estUuid(valeur) ? valeur.toLowerCase() : null;
}

/** Une demande suivie par le composant client : son statut et la phrase qui l'annonce. */
export interface Suivi {
  id: string;
  statut: StatutRequete;
  /** « Demande de résumé du chapitre 2, « Le Gardien du phare » » ; le statut s'y ajoute. */
  objet: string;
}

export function objetDemande(type: TypeRequete, chapitre: number, titreLivre: string | null): string {
  const base = `Demande de ${TYPE_EN_PHRASE[type]} du chapitre ${chapitre}`;
  return titreLivre ? `${base}, « ${titreLivre} »` : base;
}

/**
 * Phrases à annoncer entre deux rendus : seulement les demandes déjà connues dont le statut
 * a changé. Rien au premier rendu (avant null), rien pour une demande apparue entre-temps.
 */
export function annonces(avant: readonly Suivi[] | null, apres: readonly Suivi[]): string[] {
  if (avant === null) return [];
  const precedents = new Map(avant.map((s) => [s.id, s.statut]));
  const phrases: string[] = [];
  for (const suivi of apres) {
    const precedent = precedents.get(suivi.id);
    if (precedent !== undefined && precedent !== suivi.statut) {
      phrases.push(`${suivi.objet} : ${STATUT_EN_PHRASE[suivi.statut]}.`);
    }
  }
  return phrases;
}

/**
 * Fuseau des dates du registre. Le rendu se fait sur le serveur, qui ne connaît pas le
 * fuseau du lecteur : on suppose celui de l'école (ENSIAS, Rabat), écrit ici et dans la charte.
 */
export const FUSEAU = "Africa/Casablanca";

const ESPACE_INSECABLE = "\u00a0";

/**
 * Date d'une entrée du registre, en deux parties, dans le fuseau de l'école : le jour
 * (« 21 déc. », en capitales à l'affichage) et l'heure (« 21 h 54 », dont le « h » échappe
 * aux capitales). null pour une date illisible.
 */
export function dateDemande(iso: string, fuseau: string = FUSEAU): { jour: string; heure: string } | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const parties = new Intl.DateTimeFormat("fr-FR", {
    timeZone: fuseau,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const valeur = (type: Intl.DateTimeFormatPartTypes) =>
    parties.find((p) => p.type === type)?.value ?? "";
  const s = ESPACE_INSECABLE;
  return {
    jour: `${valeur("day")}${s}${valeur("month")}`,
    heure: `${valeur("hour")}${s}h${s}${valeur("minute")}`,
  };
}
