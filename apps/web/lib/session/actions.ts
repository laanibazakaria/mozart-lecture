"use server";

// Server Actions de la session : connexion, inscription (suivie d'une connexion automatique)
// et déconnexion. Le jeton ne quitte jamais le serveur : il ne vit que dans le cookie
// httpOnly. Le mot de passe n'est ni renvoyé dans l'état, ni journalisé.
// `suivant` vient d'un champ caché, donc du client : il est assaini de nouveau ici.
// redirect() lève une exception de contrôle : il est appelé hors de tout try.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connecter, inscrire } from "@/lib/api/client";
import { estErreurApi } from "@/lib/api/erreur-api";
import type { Session } from "@/lib/api/types";
import { cookieSecurise, optionsCookieSession } from "@/lib/session/cookie";
import {
  erreurApresInscription,
  erreurDeConnexion,
  erreurDInscription,
  lireChamp,
  validerConnexion,
  validerInscription,
  type EtatConnexion,
  type EtatInscription,
} from "@/lib/session/formulaires";
import { NOM_COOKIE_SESSION } from "@/lib/session/protection";
import { ACCUEIL, cheminSuivant } from "@/lib/session/suivant";

/** Pose le cookie de session à partir d'une Session validée. */
async function poserSession(session: Session) {
  (await cookies()).set(
    NOM_COOKIE_SESSION,
    session.jeton,
    optionsCookieSession(session.expireDans, cookieSecurise(process.env.COOKIE_SECURISE)),
  );
}

export async function seConnecter(etat: EtatConnexion, donnees: FormData): Promise<EtatConnexion> {
  const suivant = cheminSuivant(lireChamp(donnees, "suivant"));
  const { valeurs, erreurs } = validerConnexion(donnees);
  const base = { envoi: etat.envoi + 1, valeurs: { email: valeurs.email } };
  if (Object.keys(erreurs).length > 0) return { ...base, erreurs, erreur: null };

  try {
    await poserSession(await connecter({ email: valeurs.email, motDePasse: valeurs.motDePasse }));
  } catch (erreur) {
    if (!estErreurApi(erreur)) throw erreur;
    return { ...base, ...erreurDeConnexion(erreur) };
  }
  redirect(suivant);
}

export async function sInscrire(etat: EtatInscription, donnees: FormData): Promise<EtatInscription> {
  const suivant = cheminSuivant(lireChamp(donnees, "suivant"));
  const { valeurs, erreurs } = validerInscription(donnees);
  const base = { envoi: etat.envoi + 1, valeurs: { nom: valeurs.nom, email: valeurs.email } };
  if (Object.keys(erreurs).length > 0) return { ...base, erreurs, erreur: null };

  try {
    await inscrire(valeurs);
  } catch (erreur) {
    if (!estErreurApi(erreur)) throw erreur;
    return { ...base, ...erreurDInscription(erreur) };
  }

  // Connexion automatique : l'utilisateur vient de choisir son mot de passe.
  try {
    await poserSession(await connecter({ email: valeurs.email, motDePasse: valeurs.motDePasse }));
  } catch (erreur) {
    if (!estErreurApi(erreur)) throw erreur;
    return { ...base, erreurs: {}, erreur: erreurApresInscription(erreur), compteCree: true };
  }
  redirect(suivant);
}

/** Déconnexion : un bouton de formulaire (jamais un lien, que le préchargement suivrait). */
export async function seDeconnecter(): Promise<void> {
  (await cookies()).delete({ name: NOM_COOKIE_SESSION, path: "/" });
  redirect(ACCUEIL);
}
