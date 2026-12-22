import { Skeleton } from "@/components/ui/skeleton";
import { TAILLE_PAGE } from "@/lib/catalogue/pagination";
import { Barre, VOILE } from "@/components/squelette";
import { languesDuFiltre, libelleLangue } from "@/lib/langues";

// Chargement : la forme finale de la grille (couvertures, titre, auteur, métadonnées), sans
// contenu. Les lecteurs d'écran n'entendent qu'une phrase.
export function SqueletteCatalogue() {
  return (
    <div role="status">
      <span className="sr-only">Chargement des livres…</span>
      <div aria-hidden="true">
        {/* Le compte des résultats : une ligne de 24 px. */}
        <div className="mt-6 flex h-6 items-center">
          <Skeleton className={`h-5 w-28 rounded-sm ${VOILE}`} />
        </div>
        <ul className="mt-6 grid grid-cols-2 gap-x-5 gap-y-10 sm:mt-8 sm:grid-cols-3 sm:gap-x-6 md:grid-cols-4 xl:grid-cols-6">
          {Array.from({ length: TAILLE_PAGE }, (_, i) => (
            <li key={i}>
              <Skeleton className={`aspect-[2/3] w-full rounded-[3px] ${VOILE}`} />
              <Skeleton className={`mt-4 h-5 w-4/5 rounded-sm ${VOILE}`} />
              <Skeleton className={`mt-2 h-4 w-3/5 rounded-sm ${VOILE}`} />
              <Skeleton className={`mt-3 h-3 w-1/2 rounded-sm ${VOILE}`} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * Chargement de la ligne des critères (loading.tsx du catalogue, F6) : la recherche et le
 * filtre de langue, à leur taille, sans les critères de l'adresse (le loading.tsx ne les
 * connaît pas). Libellés réels ; le champ et le bouton en barres ; les langues en encre douce.
 * Caché aux lecteurs d'écran : ce n'est pas encore un formulaire, la zone de chargement de
 * la page annonce le chargement.
 */
export function SqueletteCriteres() {
  return (
    <>
      <div aria-hidden="true" className="w-full max-w-xl">
        <p className="mb-2 text-[0.9375rem] font-medium">Rechercher un titre ou un auteur</p>
        <div className="flex gap-2">
          <Barre className="h-11 flex-1 rounded-md" />
          <Barre className="flex h-11 items-center rounded-md px-5 text-[0.9375rem] font-medium">
            <span className="invisible">Rechercher</span>
          </Barre>
        </div>
      </div>
      <div aria-hidden="true" className="flex flex-wrap items-center gap-x-4">
        <span className="capitales text-muted-foreground">Langue</span>
        <ul className="flex flex-wrap items-center gap-x-3">
          {[null, ...languesDuFiltre(null)].map((code) => (
            <li
              key={code ?? "toutes"}
              className="inline-flex h-11 items-center px-1 text-[0.9375rem] text-muted-foreground sm:h-9"
            >
              {code === null ? "Toutes" : libelleLangue(code)}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
