import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ErreurTable } from "@/components/livre/etats";
import type { Chapitre } from "@/lib/api/types";
import type { Resultat } from "@/lib/livre-charge";
import { dureeCourte } from "@/lib/livre";
import { composerSelonLangue } from "@/lib/typographie";
import { VOILE } from "@/components/squelette";

// Table des matières de la fiche (Atelier) : une carte, une ligne par chapitre (numéro en
// pastille, titre, durée, chevron). Toute la ligne est le lien vers la lecture.

type TableProps = {
  livreId: string;
  langue: string;
  chapitres: Promise<Resultat<Chapitre[]>>;
};

function EnTeteTable() {
  return (
    <h2 id="table-des-matieres" tabIndex={-1} className="w-fit text-lg">
      Table des matières
    </h2>
  );
}

export async function TableDesMatieres({ livreId, langue, chapitres }: TableProps) {
  const resultat = await chapitres;
  if (!resultat.ok) return <ErreurTable erreur={resultat.erreur} />;
  const liste = resultat.donnees;

  return (
    <section aria-labelledby="table-des-matieres" className={classeCarteTable}>
      <div className="flex items-baseline justify-between gap-4 px-5 py-4 sm:px-6">
        <EnTeteTable />
        {liste.length > 0 && (
          <p className="text-sm text-muted-foreground tabular-nums">
            {liste.length === 1 ? "1 chapitre" : `${liste.length} chapitres`}
          </p>
        )}
      </div>
      {liste.length === 0 ? (
        <p className="border-t border-border px-5 py-4 text-muted-foreground sm:px-6">
          Aucun chapitre n’est encore disponible pour ce livre.
        </p>
      ) : (
        <ol className="border-t border-border">
          {liste.map((c) => {
            const duree = dureeCourte(c.nbMots);
            return (
              <li key={c.numero} className="border-b border-border last:border-b-0">
                <Link
                  href={`/livres/${livreId}/lire/${c.numero}`}
                  className="group grid min-h-14 grid-cols-[2rem_1fr_auto] items-center gap-x-3 px-4 py-2.5 transition-colors outline-offset-[-2px] hover:bg-accent sm:grid-cols-[2.25rem_1fr_auto] sm:gap-x-4 sm:px-6"
                >
                  <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-sm font-semibold text-accent-foreground tabular-nums group-hover:bg-card sm:size-9">
                    <span className="sr-only">Chapitre </span>
                    {c.numero}
                    <span className="sr-only"> : </span>
                  </span>
                  <span
                    lang={langue}
                    className="leading-snug font-medium"
                  >
                    {composerSelonLangue(c.titre, langue)}
                  </span>
                  <span className="flex items-center gap-2 text-sm whitespace-nowrap text-muted-foreground tabular-nums">
                    {duree && (
                      <>
                        <span className="sr-only">, lecture : </span>
                        {duree}
                      </>
                    )}
                    <ChevronRightIcon aria-hidden="true" className="size-4" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

/** La carte de la table : blanche, bordée, aux coins de 14 px. */
const classeCarteTable = "overflow-hidden rounded-xl border border-border bg-card";

/** Chargement : la forme de la table (la carte, son titre, ses lignes). */
export function SqueletteTable() {
  return (
    <div role="status" className={classeCarteTable}>
      <span className="sr-only">Chargement des chapitres…</span>
      <div aria-hidden="true">
        <div className="flex h-[3.75rem] items-center px-5 sm:px-6">
          <Skeleton className={`h-5 w-44 rounded-sm ${VOILE}`} />
        </div>
        <ul className="border-t border-border">
          {Array.from({ length: 5 }, (_, i) => (
            <li key={i} className="flex min-h-14 items-center gap-4 border-b border-border px-4 last:border-b-0 sm:px-6">
              <Skeleton className={`size-8 rounded-lg sm:size-9 ${VOILE}`} />
              <Skeleton className={`h-5 rounded-sm ${VOILE}`} style={{ width: `${55 - i * 6}%` }} />
              <Skeleton className={`ml-auto h-4 w-12 rounded-sm ${VOILE}`} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
