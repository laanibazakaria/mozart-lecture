// Chargement des données d'une fiche, côté serveur : livre et chapitres, chacun rendu comme
// un résultat (la donnée ou l'ErreurApi) plutôt que comme une promesse qui rejette. Une
// promesse lancée tôt, puis abandonnée par un notFound(), ne laisse ainsi aucun rejet non
// traité. Une erreur qui n'est pas une ErreurApi (un bogue) remonte à app/error.tsx.
import "server-only";

import { listerChapitres, lireLivre } from "@/lib/api/client";
import { estErreurApi, type ErreurApi } from "@/lib/api/erreur-api";
import type { Chapitre, Livre } from "@/lib/api/types";

export type Resultat<T> = { ok: true; donnees: T } | { ok: false; erreur: ErreurApi };

async function resultat<T>(appel: () => Promise<T>): Promise<Resultat<T>> {
  try {
    return { ok: true, donnees: await appel() };
  } catch (e) {
    if (estErreurApi(e)) return { ok: false, erreur: e };
    throw e;
  }
}

export const chargerLivre = (id: string) => resultat<Livre>(() => lireLivre(id));
export const chargerChapitres = (id: string) => resultat<Chapitre[]>(() => listerChapitres(id));

/** Un livre visible du public : disponible. Un brouillon est introuvable (EF-07). */
export function estPublic(livre: Livre): boolean {
  return livre.statut === "disponible";
}
