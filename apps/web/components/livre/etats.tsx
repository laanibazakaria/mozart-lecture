import Link from "next/link";
import { BoutonReessayer } from "@/components/catalogue/bouton-reessayer";
import { classeLienSortie, Etat, Reference } from "@/components/etat";
import type { ErreurApi, GenreErreur } from "@/lib/api/erreur-api";

// États de la fiche d'un livre : la fiche entière en erreur (titre de page), ou seulement sa
// table des matières (la fiche reste lisible). Un livre inconnu n'est pas un état : il mène
// à app/livres/[id]/not-found.tsx.

const TITRES_FICHE: Partial<Record<GenreErreur, string>> = {
  delai: "La fiche tarde à répondre",
  injoignable: "La fiche est injoignable",
  passerelle: "La fiche rencontre un problème",
  "trop-de-requetes": "Le catalogue est très sollicité",
  "reponse-invalide": "La fiche a répondu de façon inattendue",
};

/** La fiche n'a pas pu être chargée : l'état tient lieu de page (h1). */
export function ErreurFiche({ erreur }: { erreur: ErreurApi }) {
  return (
    <Etat role="alert" niveau="h1" className="mt-6 sm:mt-10" titre={TITRES_FICHE[erreur.genre] ?? "La fiche est indisponible"}>
      <p className="mt-3 text-muted-foreground">{erreur.messageUtilisateur}</p>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        {erreur.reessayable && <BoutonReessayer cible={["titre-livre", "titre-etat"]} />}
        <Link href="/" className={classeLienSortie}>
          Revenir au catalogue
        </Link>
      </div>
      <Reference requestId={erreur.requestId} />
    </Etat>
  );
}

const TITRES_TABLE: Partial<Record<GenreErreur, string>> = {
  delai: "Les chapitres tardent à venir",
  injoignable: "Les chapitres sont injoignables",
  "trop-de-requetes": "Le service des textes est très sollicité",
};

/** La table des matières n'a pas pu être chargée ; le reste de la fiche reste affiché. */
export function ErreurTable({ erreur }: { erreur: ErreurApi }) {
  return (
    <Etat role="alert" className="mt-6" titre={TITRES_TABLE[erreur.genre] ?? "Les chapitres sont indisponibles"}>
      <p className="mt-3 text-muted-foreground">{erreur.messageUtilisateur}</p>
      {erreur.reessayable && (
        <div className="mt-5">
          <BoutonReessayer cible={["table-des-matieres", "titre-etat"]} />
        </div>
      )}
      <Reference requestId={erreur.requestId} />
    </Etat>
  );
}
