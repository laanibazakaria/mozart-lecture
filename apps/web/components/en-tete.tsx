import Link from "next/link";
import { BookOpen } from "lucide-react";
import { LienNavigation } from "@/components/lien-navigation";

// En-tête commun : nom de la bibliothèque et navigation principale.
export function EnTete() {
  return (
    <header className="bg-bandeau text-bandeau-foreground">
      {/* Sous 640 px, la navigation passe sur sa propre ligne, sous le nom. */}
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 pt-3 pb-1 sm:h-16 sm:flex-nowrap sm:px-6 sm:py-0 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-bandeau-ring"
        >
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-md bg-white/10"
          >
            <BookOpen className="size-4.5 text-mise-en-avant" />
          </span>
          <span className="text-base font-semibold tracking-tight whitespace-nowrap sm:text-lg">
            MOZART <span className="font-normal text-bandeau-foreground/80">Lecture</span>
          </span>
        </Link>

        <nav aria-label="Navigation principale" className="w-full sm:w-auto">
          <ul className="-mx-3 flex items-center gap-1 sm:mx-0">
            <li>
              <LienNavigation href="/">Catalogue</LienNavigation>
            </li>
            <li>
              <LienNavigation href="/connexion">Connexion</LienNavigation>
            </li>
          </ul>
        </nav>
      </div>
      {/* Liseré orange : la couleur de mise en avant de MOZART. */}
      <div aria-hidden="true" className="h-0.5 bg-mise-en-avant" />
    </header>
  );
}
