// Chargement des demandes de /demandes, côté serveur : la liste, puis le livre de chaque
// demande, lu une seule fois par livre (sans doublon), tous en parallèle. Chaque livre est
// un résultat (la donnée ou l'ErreurApi) : un livre introuvable ne casse pas la page.
// Le résultat de chaque demande terminée est lu de même, en parallèle (lot 2).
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

/** Résultats des demandes terminées, par identifiant de demande ; lus en parallèle. */
export async function chargerResultatsDe(
  requetes: readonly Requete[],
): Promise<Map<string, Resultat<ResultatDemande>>> {
  const terminees = requetes.filter((r) => r.statut === "termine" && r.resultatId !== null);
  const lus = await Promise.all(terminees.map((r) => resultat<ResultatDemande>(() => lireResultat(r))));
  return new Map(terminees.map((r, i) => [r.id, lus[i]]));
}
