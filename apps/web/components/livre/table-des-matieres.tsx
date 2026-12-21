import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { ErreurTable } from "@/components/livre/etats";
import type { Chapitre } from "@/lib/api/types";
import type { Resultat } from "@/lib/livre-charge";
import { dureeCourte } from "@/lib/livre";
import { composerSelonLangue } from "@/lib/typographie";

// Table des matières de la fiche (section 12 de la charte) : une ligne par chapitre, entre
// deux filets, sans points de conduite. Toute la ligne est le lien vers la lecture.

type TableProps = {
  livreId: string;
  langue: string;
  chapitres: Promise<Resultat<Chapitre[]>>;
};

function EnTeteTable() {
  return (
    <h2 id="table-des-matieres" tabIndex={-1} className="w-fit text-2xl sm:text-3xl">
      Table des matières
    </h2>
  );
}

export async function TableDesMatieres({ livreId, langue, chapitres }: TableProps) {
  const resultat = await chapitres;
  if (!resultat.ok) return <ErreurTable erreur={resultat.erreur} />;
  const liste = resultat.donnees;

  return (
    <section aria-labelledby="table-des-matieres">
      <EnTeteTable />
      {liste.length === 0 ? (
        <p className="mt-4 border-t-2 border-foreground/85 pt-4 text-muted-foreground dark:border-foreground/60">
          Aucun chapitre n’est encore disponible pour ce livre.
        </p>
      ) : (
        <ol className="mt-4 border-t-2 border-foreground/85 dark:border-foreground/60">
          {liste.map((c) => {
            const duree = dureeCourte(c.nbMots);
            return (
              <li key={c.numero} className="border-b border-border">
                <Link
                  href={`/livres/${livreId}/lire/${c.numero}`}
                  className="group grid min-h-12 grid-cols-[2rem_1fr_auto] items-baseline gap-x-3 py-3 sm:grid-cols-[2.5rem_1fr_auto] sm:gap-x-4 sm:py-3.5"
                >
                  <span className="font-serif text-lg text-muted-foreground tabular-nums">
                    <span className="sr-only">Chapitre </span>
                    {c.numero}
                    <span className="sr-only"> : </span>
                  </span>
                  <span
                    lang={langue}
                    className="font-serif text-lg leading-snug decoration-mise-en-avant decoration-2 underline-offset-4 group-hover:underline sm:text-xl"
                  >
                    {composerSelonLangue(c.titre, langue)}
                  </span>
                  {duree && (
                    <span className="text-sm whitespace-nowrap text-muted-foreground tabular-nums">
                      <span className="sr-only">, lecture : </span>
                      {duree}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

const VOILE = "bg-foreground/[0.07] dark:bg-foreground/[0.09]";

/** Chargement : la forme de la table (titre, lignes entre filets). */
export function SqueletteTable() {
  return (
    <div role="status">
      <span className="sr-only">Chargement des chapitres…</span>
      <div aria-hidden="true">
        <Skeleton className={`h-8 w-56 rounded-sm ${VOILE}`} />
        <ul className="mt-4 border-t-2 border-foreground/20">
          {Array.from({ length: 5 }, (_, i) => (
            <li key={i} className="flex items-center gap-4 border-b border-border py-4">
              <Skeleton className={`h-5 w-5 rounded-sm ${VOILE}`} />
              <Skeleton className={`h-5 rounded-sm ${VOILE}`} style={{ width: `${55 - i * 6}%` }} />
              <Skeleton className={`ml-auto h-4 w-12 rounded-sm ${VOILE}`} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
