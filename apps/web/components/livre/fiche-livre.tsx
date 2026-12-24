import Link from "next/link";
import { ChevronLeftIcon } from "lucide-react";
import type { ReactNode } from "react";
import { CouvertureLivre } from "@/components/couverture-livre";
import { Barre, TitreSquelette, ZoneChargement } from "@/components/squelette";
import { SqueletteTable } from "@/components/livre/table-des-matieres";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Chapitre, Livre } from "@/lib/api/types";
import { libelleLangue } from "@/lib/langues";
import type { Resultat } from "@/lib/livre-charge";
import { dureeLecture, formaterMots, MOTS_PAR_MINUTE } from "@/lib/livre";
import { composerSelonLangue } from "@/lib/typographie";
import { cn } from "@/lib/utils";

// La fiche d'un livre (direction Atelier, section 0 de la charte) : la couverture sur son
// panneau, le titre et l'auteur, les métadonnées en tuiles, l'entrée dans la lecture, puis
// le résumé et la table des matières en cartes. La table est passée en `table`, à part.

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
        <div className={classePanneauCouverture}>
          <CouvertureLivre titre={titre} auteur={auteur} langue={langue} />
        </div>
      </div>

      <header className="fiche-titre">
        <h1
          id="titre-livre"
          tabIndex={-1}
          lang={langue}
          className={classeTitreFiche}
        >
          {composer(titre)}
        </h1>
        <p lang={langue} className="mt-2 text-base text-muted-foreground hyphens-auto sm:mt-3 sm:text-lg">
          {composer(auteur)}
        </p>
      </header>

      <div className="fiche-infos">
        <dl className={classeTuiles}>
          {colophon.map(({ terme, valeur }) => (
            <div key={terme} className={classeTuile}>
              <dt className="text-xs font-medium text-muted-foreground">{terme}</dt>
              <dd className="mt-0.5 text-[0.9375rem] leading-snug font-semibold tabular-nums">{valeur}</dd>
            </div>
          ))}
        </dl>
        {commencer}
      </div>

      {resume && (
        <section aria-labelledby="titre-resume" className="fiche-resume rounded-xl border border-border bg-card p-5 sm:p-6">
          <h2 id="titre-resume" className="text-lg">
            Résumé
          </h2>
          <p lang={langue} className="mt-2 max-w-[38rem] leading-relaxed hyphens-auto">
            {composer(resume)}
          </p>
        </section>
      )}

      <div className="fiche-table">{table}</div>
    </article>
  );
}

const classeBouton = cn(buttonVariants(), "mt-5 h-11 rounded-lg px-5 text-[0.9375rem]");

/** Le panneau de la couverture : l'ombre d'atelier, la couverture au milieu. */
const classePanneauCouverture = "rounded-xl bg-muted p-3 sm:p-5 lg:p-8";
/** Le titre du livre : Space Grotesk, 28 px, puis 36 et 48 px. */
const classeTitreFiche = "text-[1.75rem] leading-[1.1] tracking-[-0.015em] hyphens-auto sm:text-4xl lg:text-5xl";
/** Les métadonnées : des tuiles de 7,5 rem au moins, autant que la largeur en tient. */
const classeTuiles = "grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2";
const classeTuile = "rounded-lg border border-border bg-card px-3 py-2.5";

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
      className="mt-5 h-11 w-52 rounded-lg bg-foreground/[0.07] dark:bg-foreground/[0.09]"
    />
  );
}

/**
 * Chargement de la fiche (loading.tsx, F6) : la même grille (.fiche), la couverture sur son
 * panneau, le titre et l'auteur à leur interligne exact, les tuiles, le bouton et la table. Le résumé, qui peut manquer, n'est pas annoncé.
 */
export function SqueletteFiche() {
  return (
    <ZoneChargement annonce="Chargement de la fiche du livre…">
      <div className="fiche">
        <div className="fiche-couverture">
          <div className={classePanneauCouverture}>
            <Barre className="aspect-[2/3] w-full rounded-[2px_4px_4px_2px]" />
          </div>
        </div>
        <div className="fiche-titre">
          <TitreSquelette className={classeTitreFiche} />
          <div className="mt-2 text-base sm:mt-3 sm:text-lg">
            <Barre className="inline-block h-[0.7em] w-[min(100%,9ch)] align-middle" />
          </div>
        </div>
        <div className="fiche-infos">
          <div className={classeTuiles}>
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className={classeTuile}>
                <div className="flex h-4 items-center">
                  <Barre className="h-3 w-14" />
                </div>
                <div className="mt-0.5 flex h-6 items-center">
                  <Barre className="h-4" style={{ width: `${3 + (i % 3) * 1.25}rem` }} />
                </div>
              </div>
            ))}
          </div>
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
export const classeConteneurFiche = "mx-auto w-full max-w-6xl px-4 pt-4 pb-4 sm:px-6 sm:pt-6 lg:px-10 lg:pt-8";

export function RetourCatalogue() {
  return (
    <Link
      href="/"
      className="-ml-2 inline-flex h-11 items-center gap-1 rounded-lg px-2 text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:h-9"
    >
      <ChevronLeftIcon aria-hidden="true" className="size-4" /> Catalogue
    </Link>
  );
}
