"use server";

// Server Action d'une demande de résumé ou d'audio (F4). Les champs cachés sont revalidés
// avant l'appel ; la clé d'idempotence vient du formulaire, créée au rendu : un double clic
// envoie deux fois la même clé, et la passerelle ne crée qu'une demande.
// redirect() lève une exception de contrôle : il est appelé hors de tout try.
import { redirect } from "next/navigation";
import { creerRequete } from "@/lib/api/client";
import { estErreurApi } from "@/lib/api/erreur-api";
import {
  adresseApresDemande,
  ERREUR_DEMANDE_ILLISIBLE,
  erreurDeDemande,
  lireDemande,
  type EtatDemande,
} from "@/lib/demandes/formulaire";

export async function demander(etat: EtatDemande, donnees: FormData): Promise<EtatDemande> {
  const base = { envoi: etat.envoi + 1, instant: Date.now() };
  const lue = lireDemande(donnees);
  if (!lue.ok) return { ...base, erreur: ERREUR_DEMANDE_ILLISIBLE };

  let id: string;
  try {
    const { requete } = await creerRequete(lue.corps, lue.cle);
    id = requete.id;
  } catch (erreur) {
    if (!estErreurApi(erreur)) throw erreur;
    return { ...base, ...erreurDeDemande(erreur) };
  }
  redirect(adresseApresDemande(id));
}
