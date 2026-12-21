import Link from "next/link";
import { BoutonReessayer } from "@/components/catalogue/bouton-reessayer";
import { classeLienSortie, Etat, Reference } from "@/components/etat";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { ErreurApi, GenreErreur } from "@/lib/api/erreur-api";
import { adresseConnexion } from "@/lib/session/suivant";
import { cn } from "@/lib/utils";

// États de /demandes (sections 7 et 14 de la charte). La page a déjà son titre « Mes
// demandes » : chaque état est un h2.

/** Aucune demande : on dit pourquoi, et où en faire une. */
export function AucuneDemande() {
  return (
    <Etat titre="Aucune demande pour le moment">
      <p className="mt-3 text-muted-foreground">
        Ouvrez un chapitre, puis demandez son résumé ou sa version audio : la demande
        apparaîtra ici, avec son avancement.
      </p>
      <div className="mt-5">
        <Link href="/" className={classeLienSortie}>
          Parcourir le catalogue
        </Link>
      </div>
    </Etat>
  );
}

/** Jeton refusé (401) alors que le cookie existe : expiré, ou clé renouvelée. */
export function ConnexionRequiseDemandes() {
  return (
    <Etat titre="Connectez-vous pour voir vos demandes">
      <p className="mt-3 text-muted-foreground">Votre session a expiré. Vos demandes vous attendent.</p>
      <div className="mt-6">
        <Link
          href={adresseConnexion("/demandes")}
          className={cn(buttonVariants(), "h-11 rounded-md px-5 text-[0.9375rem]")}
        >
          Se connecter
        </Link>
      </div>
    </Etat>
  );
}

const TITRES: Partial<Record<GenreErreur, string>> = {
  delai: "Vos demandes tardent à venir",
  injoignable: "Le service des demandes est injoignable",
  "trop-de-requetes": "Le service des demandes est très sollicité",
  "reponse-invalide": "Le service des demandes a répondu de façon inattendue",
};

/** La liste n'a pas pu être lue : la référence et un nouvel essai. */
export function ErreurDemandes({ erreur }: { erreur: ErreurApi }) {
  return (
    <Etat role="alert" titre={TITRES[erreur.genre] ?? "Vos demandes sont indisponibles"}>
      <p className="mt-3 text-muted-foreground">{erreur.messageUtilisateur}</p>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        <BoutonReessayer cible={["titre-etat"]} />
        <Link href="/" className={classeLienSortie}>
          Revenir au catalogue
        </Link>
      </div>
      <Reference requestId={erreur.requestId} />
    </Etat>
  );
}

const VOILE = "bg-foreground/[0.07] dark:bg-foreground/[0.09]";

/** Chargement : trois entrées du registre, à leur forme. */
export function SqueletteRegistre() {
  return (
    <div role="status" className="registre">
      <span className="sr-only">Chargement de vos demandes…</span>
      <div aria-hidden="true">
        {[64, 48, 56].map((largeur, i) => (
          <div key={i} className="demande">
            <div className="demande-date">
              <Skeleton className={`h-3 w-24 rounded-sm ${VOILE}`} />
            </div>
            <div className="demande-corps space-y-2.5">
              <Skeleton className={`h-5 rounded-sm ${VOILE}`} style={{ width: `${largeur}%` }} />
              <Skeleton className={`h-4 w-40 rounded-sm ${VOILE}`} />
            </div>
            <div className="demande-statut">
              <Skeleton className={`h-6 w-20 rounded-[2px] ${VOILE}`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
