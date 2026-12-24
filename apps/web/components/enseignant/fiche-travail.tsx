import type { ReactNode } from "react";
import Link from "next/link";
import { CouvertureLivre } from "@/components/couverture-livre";
import { BadgeStatutLivre } from "@/components/enseignant/badge-statut-livre";
import type { Livre } from "@/lib/api/types";
import { aEteModifie, dateLivre } from "@/lib/enseignant/statut";
import { libelleLangue } from "@/lib/langues";
import { formaterMots } from "@/lib/livre";
import { composerSelonLangue, typographier } from "@/lib/typographie";

// La fiche de travail d'un livre (F5 ; Atelier, sections 15 et 0 de la charte) : la
// couverture générée sur son panneau, en aperçu de ce que verra le catalogue ; le titre et
// l'auteur ; les tuiles des métadonnées, ouvertes par le statut (une pastille qui écrit son
// mot) ; une phrase qui dit ce que le statut implique ; le résumé en carte. `suite` reçoit
// l'étape du texte.

/** Les métadonnées : des tuiles de 7,5 rem au moins, comme sur la fiche publique. */
export const classeTuiles = "grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2";
export const classeTuile = "rounded-lg border border-border bg-card px-3 py-2.5";
/** Le titre du livre : Space Grotesk, 28, 36 puis 44 px. */
export const classeTitreTravail = "text-[1.75rem] leading-[1.1] tracking-[-0.015em] hyphens-auto sm:text-4xl lg:text-[2.75rem]";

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
          className={`w-fit ${classeTitreTravail}`}
        >
          {composer(titre)}
        </h1>
        <p lang={langue} className="mt-2 text-base text-muted-foreground hyphens-auto sm:mt-3 sm:text-lg">
          {composer(auteur)}
        </p>
      </header>

      <div className="atelier-infos">
        <dl className={classeTuiles}>
          {colophon.map(({ terme, valeur }) => (
            <div key={terme} className={classeTuile}>
              <dt className="text-xs font-medium text-muted-foreground">{terme}</dt>
              <dd className="mt-0.5 text-[0.9375rem] leading-snug font-semibold tabular-nums">{valeur}</dd>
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
        <section aria-labelledby="titre-resume" className="atelier-resume rounded-xl border border-border bg-card p-5 sm:p-6">
          <h2 id="titre-resume" className="text-lg">
            Résumé
          </h2>
          <p lang={langue} className="mt-2 max-w-[38rem] leading-relaxed hyphens-auto">
            {composer(resume)}
          </p>
        </section>
      )}

      {suite && <div className="atelier-suite">{suite}</div>}
    </article>
  );
}
