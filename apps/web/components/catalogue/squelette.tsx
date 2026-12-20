import { Skeleton } from "@/components/ui/skeleton";
import { TAILLE_PAGE } from "@/lib/catalogue/pagination";

// bg-muted se confond avec le papier en clair : un voile d’encre, un peu plus marqué.
const VOILE = "bg-foreground/[0.07] dark:bg-foreground/[0.09]";

// Chargement : la forme finale de la grille (couvertures, titre, auteur, métadonnées), sans
// contenu. Les lecteurs d'écran n'entendent qu'une phrase.
export function SqueletteCatalogue() {
  return (
    <div role="status">
      <span className="sr-only">Chargement des livres…</span>
      <div aria-hidden="true">
        <Skeleton className={`mt-6 h-5 w-28 rounded-sm ${VOILE}`} />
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
