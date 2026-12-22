import type { ReactNode } from "react";
import Link from "next/link";
import { CouvertureLivre } from "@/components/couverture-livre";
import { BadgeStatutLivre } from "@/components/enseignant/badge-statut-livre";
import type { Livre } from "@/lib/api/types";
import { aEteModifie, dateLivre } from "@/lib/enseignant/statut";
import { libelleLangue } from "@/lib/langues";
import { formaterMots } from "@/lib/livre";
import { composerSelonLangue, typographier } from "@/lib/typographie";

// La fiche de travail d'un livre (F5, section 15 de la charte) : la couverture générée, en
// aperçu de ce que verra le catalogue ; le titre et l'auteur ; le colophon, ouvert par le
// statut (un tampon qui écrit son mot) ; une phrase qui dit ce que le statut implique ; le
// résumé. `suite` reçoit l'étape du texte (lot 2).

export const ID_TITRE_LIVRE = "titre-livre";

type FicheTravailProps = {
  livre: Livre;
  /** La fiche vient d'être créée : on le dit. */
  cree: boolean;
  suite?: ReactNode;
};

export function FicheTravail({ livre, cree, suite }: FicheTravailProps) {
  const { titre, auteur, annee, langue, resume, statut, nbChapitres, nbMots } = livre;
  const composer = (texte: string) => composerSelonLangue(texte, langue);
  const creeLe = dateLivre(livre.creeLe);
  const majLe = aEteModifie(livre) ? dateLivre(livre.majLe) : null;

  const colophon: { terme: string; valeur: ReactNode }[] = [
    { terme: "Statut", valeur: <BadgeStatutLivre statut={statut} /> },
    ...(annee === null ? [] : [{ terme: "Année", valeur: String(annee) }]),
    { terme: "Langue", valeur: libelleLangue(langue) },
    // Sans texte importé, ni chapitres ni longueur : rien n'annonce une absence chiffrée.
    ...(nbChapitres > 0
      ? [
          { terme: "Chapitres", valeur: String(nbChapitres) },
          { terme: "Longueur", valeur: formaterMots(nbMots) },
        ]
      : []),
    ...(creeLe ? [{ terme: "Créée le", valeur: creeLe }] : []),
    ...(majLe ? [{ terme: "Modifiée le", valeur: majLe }] : []),
  ];

  return (
    <article className="atelier">
      <div className="atelier-couverture">
        <CouvertureLivre titre={titre} auteur={auteur} langue={langue} />
      </div>

      <header className="atelier-titre">
        <h1
          id={ID_TITRE_LIVRE}
          tabIndex={-1}
          lang={langue}
          className="w-fit text-[1.75rem] leading-[1.1] hyphens-auto sm:text-[2.5rem] lg:text-5xl"
        >
          {composer(titre)}
        </h1>
        <p lang={langue} className="mt-2 font-serif text-lg italic text-muted-foreground hyphens-auto sm:mt-3 sm:text-xl">
          {composer(auteur)}
        </p>
      </header>

      <div className="atelier-infos">
        <dl className="flex flex-wrap items-start gap-x-8 gap-y-4 border-y border-border py-4 sm:gap-x-10">
          {colophon.map(({ terme, valeur }) => (
            <div key={terme}>
              <dt className="capitales text-muted-foreground">{terme}</dt>
              <dd className="mt-1 text-[0.9375rem] whitespace-nowrap tabular-nums">{valeur}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 max-w-[38rem] text-[0.9375rem] text-muted-foreground">
          {cree && <strong className="font-semibold text-foreground">Fiche créée. </strong>}
          {statut === "brouillon"
            ? typographier(
                "Ce livre est un brouillon : il n’apparaît pas encore dans le catalogue. Il y entrera quelques secondes après l’import de son texte.",
              )
            : typographier("Ce livre est disponible dans le catalogue.")}
        </p>
        {statut === "disponible" && (
          <Link
            href={`/livres/${livre.id}`}
            className="lien-fiche-publique mt-2 inline-flex h-11 items-center rounded-sm text-[0.9375rem] font-medium text-foreground underline decoration-muted-foreground decoration-1 underline-offset-4 hover:decoration-foreground hover:decoration-2 sm:h-9"
          >
            Voir la fiche publique
          </Link>
        )}
      </div>

      {resume && (
        <section aria-labelledby="titre-resume" className="atelier-resume">
          <h2 id="titre-resume" className="text-xl sm:text-2xl">
            Résumé
          </h2>
          <p lang={langue} className="mt-3 max-w-[38rem] font-serif text-[1.0625rem] leading-relaxed hyphens-auto sm:text-[1.125rem]">
            {composer(resume)}
          </p>
        </section>
      )}

      {suite && <div className="atelier-suite">{suite}</div>}
    </article>
  );
}
