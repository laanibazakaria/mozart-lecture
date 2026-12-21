import Link from "next/link";
import { ConnexionRequise, ErreurTexte } from "@/components/lecteur/etats";
import { classeLienSortie } from "@/components/etat";
import type { ChapitreTexte } from "@/lib/api/types";
import { adresseChapitre, aLettrine, paragraphes, type ChapitreRepere, type Voisins } from "@/lib/lecture";
import type { Resultat } from "@/lib/livre-charge";
import { composerSelonLangue } from "@/lib/typographie";
import { cn } from "@/lib/utils";

// Le texte d'un chapitre et la navigation de fin de chapitre (section 12 de la charte).
// Tous deux attendent le même texte, réservé aux connectés : chargés dans un Suspense, ils
// n'empêchent pas la page de répondre 404 plus tôt pour un livre ou un numéro inconnu.

type TexteProps = {
  livreId: string;
  numero: number;
  langue: string;
  texte: Promise<Resultat<ChapitreTexte>>;
};

export async function TexteChapitre({ livreId, numero, langue, texte }: TexteProps) {
  const resultat = await texte;
  if (!resultat.ok) {
    if (resultat.erreur.genre === "non-connecte") {
      return <ConnexionRequise livreId={livreId} adresse={adresseChapitre(livreId, numero)} />;
    }
    return <ErreurTexte erreur={resultat.erreur} livreId={livreId} />;
  }

  const blocs = paragraphes(resultat.donnees.texte);
  if (blocs.length === 0) {
    return (
      <p lang="fr" className="mt-10 border-t-2 border-foreground/85 pt-4 text-muted-foreground dark:border-foreground/60">
        Ce chapitre ne contient aucun texte.
      </p>
    );
  }

  const lettrine = aLettrine(blocs[0]);
  return (
    <div className="lecteur-texte">
      {/* Barre de progression : CSS seul, décorative, absente en mouvement réduit. */}
      <div className="lecture-progression" aria-hidden="true" />
      {blocs.map((bloc, i) => (
        <p key={i} data-lettrine={i === 0 && lettrine ? "" : undefined}>
          {composerSelonLangue(bloc, langue)}
        </p>
      ))}
    </div>
  );
}

type FinProps = {
  livreId: string;
  langue: string;
  voisins: Voisins<ChapitreRepere>;
  texte: Promise<Resultat<ChapitreTexte>>;
};

/**
 * Fin de chapitre : vers le précédent et le suivant (rel="prev", rel="next"), avec un fondu
 * enchaîné ; « Fin du livre » au dernier. Seulement sous un texte affiché : l'état
 * « connexion requise » a ses propres sorties.
 */
export async function FinDeChapitre({ livreId, langue, voisins, texte }: FinProps) {
  const resultat = await texte;
  if (!resultat.ok) return null;
  const { precedent, suivant } = voisins;

  return (
    <nav aria-label="Chapitres" lang="fr" className="lecteur-fin">
      <ul className="grid border-t-2 border-foreground/85 sm:grid-cols-2 dark:border-foreground/60">
        {precedent && (
          <li className="border-b border-border sm:border-b-0">
            <LienVoisin sens="precedent" livreId={livreId} chapitre={precedent} langue={langue} />
          </li>
        )}
        {/* Le filet vertical sépare deux liens ; seul, le suivant reste à droite. */}
        <li className={precedent ? "sm:border-l sm:border-border" : "sm:col-start-2"}>
          {suivant ? (
            <LienVoisin sens="suivant" livreId={livreId} chapitre={suivant} langue={langue} />
          ) : (
            <div className="flex min-h-16 flex-col justify-center gap-1.5 py-5 sm:items-end sm:pl-6 sm:text-right">
              <p className="font-serif text-xl italic">Fin du livre</p>
              <Link href={`/livres/${livreId}`} className={classeLienSortie}>
                Revenir à la fiche
              </Link>
            </div>
          )}
        </li>
      </ul>
    </nav>
  );
}

const LIBELLES = { precedent: "Chapitre précédent", suivant: "Chapitre suivant" } as const;

type LienVoisinProps = {
  sens: keyof typeof LIBELLES;
  livreId: string;
  chapitre: ChapitreRepere;
  langue: string;
};

/**
 * Un chapitre voisin : les deux sens ont le même poids (même libellé, même titre, même
 * hauteur de 64 px au moins) ; seuls la flèche et l'alignement changent.
 */
function LienVoisin({ sens, livreId, chapitre, langue }: LienVoisinProps) {
  const suivant = sens === "suivant";
  return (
    <Link
      href={adresseChapitre(livreId, chapitre.numero)}
      rel={suivant ? "next" : "prev"}
      transitionTypes={["chapitre"]}
      className={cn(
        "group flex min-h-16 flex-col justify-center gap-1.5 py-5",
        suivant ? "sm:items-end sm:pl-6 sm:text-right" : "sm:pr-6",
      )}
    >
      <span className="text-sm font-medium text-muted-foreground">
        {!suivant && <span aria-hidden="true">← </span>}
        {LIBELLES[sens]}
        {suivant && <span aria-hidden="true"> →</span>}
      </span>
      <span
        lang={langue}
        className="font-serif text-xl leading-snug decoration-mise-en-avant decoration-2 underline-offset-4 group-hover:underline"
      >
        {composerSelonLangue(chapitre.titre, langue)}
      </span>
    </Link>
  );
}
