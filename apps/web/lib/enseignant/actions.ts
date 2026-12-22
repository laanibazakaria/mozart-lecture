"use server";

// Server Action de l'espace enseignant (F5) : la création d'une fiche. Les champs sont
// validés avant l'appel ; la passerelle juge du rôle (403) et du reste (400).
// redirect() lève une exception de contrôle : il est appelé hors de tout try.
import { redirect } from "next/navigation";
import { creerLivre } from "@/lib/api/client";
import { estErreurApi } from "@/lib/api/erreur-api";
import {
  adresseLivreEnseignant,
  erreurDeCreation,
  validerLivre,
  type EtatLivre,
} from "@/lib/enseignant/formulaire-livre";

export async function creerFiche(etat: EtatLivre, donnees: FormData): Promise<EtatLivre> {
  const lu = validerLivre(donnees);
  const base = { envoi: etat.envoi + 1, valeurs: lu.valeurs };
  if (!lu.ok) return { ...base, erreurs: lu.erreurs, erreur: null };

  let id: string;
  try {
    id = (await creerLivre(lu.corps)).id;
  } catch (erreur) {
    if (!estErreurApi(erreur)) throw erreur;
    return { ...base, erreurs: {}, ...erreurDeCreation(erreur) };
  }
  redirect(adresseLivreEnseignant(id, true));
}
