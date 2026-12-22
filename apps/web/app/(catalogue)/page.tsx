// Page d'accueil : le catalogue. Recherche, filtre de langue et pagination vivent dans l'URL
// (?q=…&langue=…&page=…), ramenée à sa forme canonique par proxy.ts, avant la page (F6 : un
// vrai 307 ; ici, sous le loading.tsx, la redirection partirait après le début du flux).
// La vérification reste dans la page, en filet, si le proxy était contourné.
import { Suspense, ViewTransition } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ZoneAnnonce } from "@/components/catalogue/annonce";
import { classeConteneurCatalogue, EnTeteCatalogue } from "@/components/catalogue/en-tete-catalogue";
import { FiltreLangue } from "@/components/catalogue/filtre-langue";
import { Recherche } from "@/components/catalogue/recherche";
import { Resultats } from "@/components/catalogue/resultats";
import { SqueletteCatalogue } from "@/components/catalogue/squelette";
import {
  chaineCanonique,
  lireCriteres,
  redirectionCanonique,
  titreCatalogue,
  type ParametresRecus,
} from "@/lib/catalogue/parametres";

type PageCatalogueProps = {
  searchParams: Promise<ParametresRecus>;
};

export async function generateMetadata({ searchParams }: PageCatalogueProps): Promise<Metadata> {
  return { title: titreCatalogue(lireCriteres(await searchParams)) };
}

export default async function PageCatalogue({ searchParams }: PageCatalogueProps) {
  const recus = await searchParams;
  const canonique = redirectionCanonique(recus);
  if (canonique) redirect(canonique);
  const criteres = lireCriteres(recus);

  return (
    <div className={classeConteneurCatalogue}>
      <EnTeteCatalogue
        criteres={
          <>
            <Recherche q={criteres.q} langue={criteres.langue} />
            <FiltreLangue q={criteres.q} langue={criteres.langue} />
          </>
        }
      />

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
