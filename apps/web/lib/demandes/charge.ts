// Chargement des demandes de /demandes, côté serveur : la liste, puis le livre de chaque
// demande, lu une seule fois par livre (sans doublon), tous en parallèle. Chaque livre est
// un résultat (la donnée ou l'ErreurApi) : un livre introuvable ne casse pas la page.
// Le résultat de chaque demande terminée est lu en parallèle, sans retenir la page (lot 2).
import "server-only";

import { listerRequetes, lireResultat } from "@/lib/api/client";
import type { Livre, Requete, Resultat as ResultatDemande } from "@/lib/api/types";
import { estUuid } from "@/lib/api/validation";
import { idsLivres, triees } from "@/lib/demandes/statut";
import { chargerLivre, resultat, type Resultat } from "@/lib/livre-charge";

export const chargerRequetes = () =>
  resultat<Requete[]>(async () => triees(await listerRequetes()));

/** Livres des demandes, par identifiant en minuscules. Un identifiant mal formé n'est pas lu. */
export async function chargerLivresDe(requetes: readonly Requete[]): Promise<Map<string, Resultat<Livre>>> {
  const ids = idsLivres(requetes).filter((id) => estUuid(id));
  const livres = await Promise.all(ids.map((id) => chargerLivre(id)));
  return new Map(ids.map((id, i) => [id, livres[i]]));
}

/**
 * Résultats des demandes terminées, par identifiant de demande : des promesses lancées en
 * parallèle, **non attendues** ici. Chaque entrée du registre attend la sienne sous un
 * Suspense : les badges s'affichent sans attendre les résultats (EF-05). Une promesse ne
 * rejette jamais : `resultat()` change toute erreur en `{ ok: false }`.
 */
export function chargerResultatsDe(
  requetes: readonly Requete[],
): Map<string, Promise<Resultat<ResultatDemande>>> {
  const terminees = requetes.filter((r) => r.statut === "termine" && r.resultatId !== null);
  return new Map(terminees.map((r) => [r.id, resultat<ResultatDemande>(() => lireResultat(r))]));
}
