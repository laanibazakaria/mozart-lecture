import Link from "next/link";
import type { ReactNode } from "react";
import { CouvertureLivre } from "@/components/couverture-livre";
import { Barre, ColophonSquelette, TitreSquelette, ZoneChargement } from "@/components/squelette";
import { SqueletteTable } from "@/components/livre/table-des-matieres";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Chapitre, Livre } from "@/lib/api/types";
import { libelleLangue } from "@/lib/langues";
import type { Resultat } from "@/lib/livre-charge";
import { dureeLecture, formaterMots, MOTS_PAR_MINUTE } from "@/lib/livre";
import { composerSelonLangue } from "@/lib/typographie";
import { cn } from "@/lib/utils";

// La fiche d'un livre, comme une page de titre d'édition (section 12 de la charte) :
// la grande couverture, le titre et l'auteur, le colophon des métadonnées, l'entrée dans la
// lecture, le résumé. La table des matières est passée en `table`, chargée à part.

type FicheProps = {
  livre: Livre;
  /** L'entrée dans la lecture (dépend des chapitres, chargée à part). */
  commencer: ReactNode;
  table: ReactNode;
};

export function FicheLivre({ livre, commencer, table }: FicheProps) {
  const { titre, auteur, annee, langue, resume, nbChapitres, nbMots } = livre;
  const composer = (texte: string) => composerSelonLangue(texte, langue);
  const duree = dureeLecture(nbMots);

  const colophon: { terme: string; valeur: string }[] = [
    ...(annee === null ? [] : [{ terme: "Année", valeur: String(annee) }]),
    { terme: "Langue", valeur: libelleLangue(langue) },
    // Pas d'unité qui répète l'étiquette (« Chapitres : 12 ») ; « mots » et « min » en sont.
    { terme: "Chapitres", valeur: String(nbChapitres) },
    { terme: "Longueur", valeur: formaterMots(nbMots) },
    // « environ 12 min », mais « moins d'une minute » se suffit.
    ...(duree
      ? [{ terme: "Lecture", valeur: nbMots < MOTS_PAR_MINUTE ? duree : `environ ${duree}` }]
      : []),
  ];

  return (
    <article className="fiche">
      <div className="fiche-couverture">
        <CouvertureLivre titre={titre} auteur={auteur} langue={langue} />
      </div>

      <header className="fiche-titre">
        <h1
          id="titre-livre"
          tabIndex={-1}
          lang={langue}
          className="text-[1.75rem] leading-[1.1] hyphens-auto sm:text-5xl lg:text-6xl lg:leading-[1.05]"
        >
          {composer(titre)}
        </h1>
        <p lang={langue} className="mt-2 font-serif text-lg italic text-muted-foreground hyphens-auto sm:mt-4 sm:text-2xl">
          {composer(auteur)}
        </p>
      </header>

      <div className="fiche-infos">
        <dl className="flex flex-wrap gap-x-8 gap-y-4 border-y border-border py-4 sm:gap-x-10">
          {colophon.map(({ terme, valeur }) => (
            <div key={terme}>
              <dt className="capitales text-muted-foreground">{terme}</dt>
              <dd className="mt-1 text-[0.9375rem] whitespace-nowrap tabular-nums">{valeur}</dd>
            </div>
          ))}
        </dl>
        {commencer}
      </div>

      {resume && (
        <section aria-labelledby="titre-resume" className="fiche-resume">
          <h2 id="titre-resume" className="text-2xl sm:text-3xl">
            Résumé
          </h2>
          <p lang={langue} className="mt-3 max-w-[38rem] font-serif text-[1.125rem] leading-relaxed hyphens-auto sm:text-[1.1875rem]">
            {composer(resume)}
          </p>
        </section>
      )}

      <div className="fiche-table">{table}</div>
    </article>
  );
}

const classeBouton = cn(buttonVariants(), "mt-6 h-11 rounded-md px-5 text-[0.9375rem]");

/** « Commencer la lecture » : vers le premier chapitre, s'il y en a un. */
export async function Commencer({
  livreId,
  chapitres,
}: {
  livreId: string;
  chapitres: Promise<Resultat<Chapitre[]>>;
}) {
  const resultat = await chapitres;
  const premier = resultat.ok ? resultat.donnees[0] : undefined;
  if (!premier) return null;
  return (
    <Link href={`/livres/${livreId}/lire/${premier.numero}`} className={classeBouton}>
      Commencer la lecture
    </Link>
  );
}

export function SqueletteCommencer() {
  return (
    <Skeleton
      aria-hidden="true"
      className="mt-6 h-11 w-52 rounded-md bg-foreground/[0.07] dark:bg-foreground/[0.09]"
    />
  );
}

/**
 * Chargement de la fiche (loading.tsx, F6) : la même grille (.fiche), la couverture à son
 * format, le titre et l'auteur sur une ligne chacun, à leur interligne exact, le colophon,
 * le bouton et la table. Le résumé, qui peut manquer, n'est pas annoncé.
 */
export function SqueletteFiche() {
  return (
    <ZoneChargement annonce="Chargement de la fiche du livre…">
      <div className="fiche">
        <div className="fiche-couverture">
          <Barre className="aspect-[2/3] w-full rounded-[2px_4px_4px_2px]" />
        </div>
        <div className="fiche-titre">
          <TitreSquelette className="text-[1.75rem] leading-[1.1] sm:text-5xl lg:text-6xl lg:leading-[1.05]" />
          <div className="mt-2 text-lg sm:mt-4 sm:text-2xl">
            <Barre className="inline-block h-[0.7em] w-[min(100%,9ch)] align-middle" />
          </div>
        </div>
        <div className="fiche-infos">
          <ColophonSquelette termes={5} />
          <SqueletteCommencer />
        </div>
        <div className="fiche-table">
          <SqueletteTable />
        </div>
      </div>
    </ZoneChargement>
  );
}

/** Conteneur de la fiche et retour au catalogue, partagés par la page et son loading.tsx. */
export const classeConteneurFiche = "mx-auto w-full max-w-6xl px-4 pt-6 pb-4 sm:px-6 sm:pt-10 lg:px-8";

export function RetourCatalogue() {
  return (
    <Link
      href="/"
      className="-ml-1 inline-flex h-11 items-center gap-1.5 rounded-sm px-1 text-[0.9375rem] text-muted-foreground hover:text-foreground sm:h-9"
    >
      <span aria-hidden="true">←</span> Catalogue
    </Link>
  );
}
