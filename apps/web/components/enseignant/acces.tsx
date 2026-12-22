import type { ReactNode } from "react";
import { AccesRefuse, ConnexionRequiseEnseignant, ErreurEnseignant } from "@/components/enseignant/etats";
import { lireSession } from "@/lib/api/client";

/**
 * L'état qui remplace une page de l'espace enseignant, ou null pour l'afficher.
 * Le rôle lu par /auth/moi (une fois par requête, partagé avec l'en-tête) ne sert qu'à
 * l'affichage : la passerelle reste seule juge, et répond 403 à un étudiant qui enverrait
 * quand même un formulaire. Écart signalé : la page refusée répond 200, pas 403
 * (forbidden() exigerait le drapeau expérimental authInterrupts).
 * Sans cookie, proxy.ts a déjà renvoyé vers /connexion ; le cas reste traité.
 */
export async function etatAccesEnseignant(adresse: string): Promise<ReactNode | null> {
  const session = await lireSession();
  if (!session.connecte) {
    if (session.erreur === null || session.erreur.genre === "non-connecte") {
      return <ConnexionRequiseEnseignant adresse={adresse} />;
    }
    return <ErreurEnseignant erreur={session.erreur} titre="L’espace enseignant est indisponible" />;
  }
  if (session.utilisateur.role !== "enseignant") return <AccesRefuse />;
  return null;
}

/**
 * Le titre du document de l'état qui remplace la page (F6), ou null pour un enseignant :
 * le titre suit l'état affiché. Même session mémorisée que etatAccesEnseignant.
 */
export async function titreRefusEnseignant(): Promise<string | null> {
  const session = await lireSession();
  if (!session.connecte) {
    if (session.erreur === null || session.erreur.genre === "non-connecte") return "Connexion requise";
    return "Espace enseignant indisponible";
  }
  if (session.utilisateur.role !== "enseignant") return "Espace réservé aux enseignants";
  return null;
}
