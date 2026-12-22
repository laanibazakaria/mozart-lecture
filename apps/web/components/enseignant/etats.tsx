import type { ReactNode } from "react";
import Link from "next/link";
import { BoutonReessayer } from "@/components/catalogue/bouton-reessayer";
import { classeLienSortie, Etat, Reference } from "@/components/etat";
import { buttonVariants } from "@/components/ui/button";
import type { ErreurApi, GenreErreur } from "@/lib/api/erreur-api";
import { adresseConnexion } from "@/lib/session/suivant";
import { cn } from "@/lib/utils";

// États de l'espace enseignant (sections 7 et 15 de la charte). Chacun tient lieu de page :
// un h1 sous le filet d'encre, dans le conteneur et la marge haute du catalogue.

function PageEtat({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-6xl px-4 pt-10 pb-16 sm:px-6 sm:pt-16 lg:px-8">{children}</div>;
}

/**
 * Accès refusé : le rôle lu par /auth/moi n'est pas « enseignant ». La passerelle, qui seule
 * juge, répondrait 403 à l'envoi ; le même message s'y affiche.
 */
export function AccesRefuse() {
  return (
    <PageEtat>
      <Etat niveau="h1" className="mt-0" titre="Cet espace est réservé aux enseignants">
        <p className="mt-3 text-muted-foreground">
          Votre compte ne permet pas d’ajouter des livres au catalogue. Vous pouvez toujours lire
          les livres disponibles et demander leurs résumés.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-1">
          <Link href="/" className={classeLienSortie}>
            Parcourir le catalogue
          </Link>
          <Link href="/demandes" className={classeLienSortie}>
            Mes demandes
          </Link>
        </div>
      </Etat>
    </PageEtat>
  );
}

/** Cookie présent mais jeton refusé (401) : expiré, ou clé renouvelée. */
export function ConnexionRequiseEnseignant({ adresse }: { adresse: string }) {
  return (
    <PageEtat>
      <Etat niveau="h1" className="mt-0" titre="Connectez-vous pour ajouter un livre">
        <p className="mt-3 text-muted-foreground">Votre session a expiré.</p>
        <div className="mt-6">
          <Link
            href={adresseConnexion(adresse)}
            className={cn(buttonVariants(), "h-11 rounded-md px-5 text-[0.9375rem]")}
          >
            Se connecter
          </Link>
        </div>
      </Etat>
    </PageEtat>
  );
}

const TITRES: Partial<Record<GenreErreur, string>> = {
  delai: "Le service tarde à répondre",
  injoignable: "Le service est injoignable",
  "trop-de-requetes": "Le service est très sollicité",
  "reponse-invalide": "Le service a répondu de façon inattendue",
};

/** Session ou fiche illisibles (panne) : la nature, la référence et un nouvel essai. */
export function ErreurEnseignant({ erreur, titre }: { erreur: ErreurApi; titre: string }) {
  return (
    <PageEtat>
      <Etat niveau="h1" role="alert" className="mt-0" titre={TITRES[erreur.genre] ?? titre}>
        <p className="mt-3 text-muted-foreground">{erreur.messageUtilisateur}</p>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
          <BoutonReessayer cible={["titre-etat"]} />
          <Link href="/" className={classeLienSortie}>
            Revenir au catalogue
          </Link>
        </div>
        <Reference requestId={erreur.requestId} />
      </Etat>
    </PageEtat>
  );
}
