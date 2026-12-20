// Page d'accueil : le catalogue. Recherche, filtre de langue et pagination vivent dans l'URL
// (?q=…&langue=…&page=…), qui est d'abord ramenée à sa forme canonique.
import { Suspense, ViewTransition } from "react";
import { redirect } from "next/navigation";
import { ZoneAnnonce } from "@/components/catalogue/annonce";
import { FiltreLangue } from "@/components/catalogue/filtre-langue";
import { Recherche } from "@/components/catalogue/recherche";
import { Resultats } from "@/components/catalogue/resultats";
import { SqueletteCatalogue } from "@/components/catalogue/squelette";
import {
  chaineCanonique,
  lireCriteres,
  redirectionCanonique,
  type ParametresRecus,
} from "@/lib/catalogue/parametres";

type PageCatalogueProps = {
  searchParams: Promise<ParametresRecus>;
};

export default async function PageCatalogue({ searchParams }: PageCatalogueProps) {
  const recus = await searchParams;
  const canonique = redirectionCanonique(recus);
  if (canonique) redirect(canonique);
  const criteres = lireCriteres(recus);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 sm:pt-16 lg:px-8">
      <header className="max-w-2xl">
        <h1 className="text-[2rem] leading-tight sm:text-5xl">Catalogue</h1>
        <p className="mt-3 hidden text-lg text-muted-foreground sm:block">
          Des livres du domaine public, à lire chapitre par chapitre, à résumer ou à écouter.
        </p>
      </header>

      <div className="mt-4 flex flex-col gap-3 border-b border-border pb-3 sm:mt-10 sm:gap-6 sm:pb-6 lg:flex-row lg:items-end lg:justify-between">
        <Recherche q={criteres.q} langue={criteres.langue} />
        <FiltreLangue q={criteres.q} langue={criteres.langue} />
      </div>

      {/* Annonce des résultats, hors du Suspense pour être toujours présente. */}
      <ZoneAnnonce />

      {/* Une nouvelle recherche (nouvelle clé) remontre le squelette ; le passage du squelette
          aux résultats est un fondu enchaîné, supprimé si le mouvement est réduit. */}
      <Suspense
        key={chaineCanonique(criteres)}
        fallback={
          <ViewTransition exit="fondu-sortie" default="none">
            <SqueletteCatalogue />
          </ViewTransition>
        }
      >
        <ViewTransition enter="fondu-entree" default="none">
          <Resultats criteres={criteres} />
        </ViewTransition>
      </Suspense>
    </div>
  );
}
