import type { Metadata } from "next";
import Link from "next/link";
import { classeLienSortie, Etat } from "@/components/etat";

// Page introuvable (404) générique : une adresse qui ne correspond à aucune page. Les livres
// et les chapitres ont la leur (app/livres/not-found.tsx, app/livres/[id]/lire/not-found.tsx).
// Le même état que les autres pages introuvables (section 7 de la charte).
export const metadata: Metadata = { title: "Page introuvable" };

export default function PageIntrouvable() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 sm:pt-16 lg:px-8">
      <Etat niveau="h1" className="mt-0" titre="Cette page est introuvable">
        <p className="mt-3 text-muted-foreground">
          L’adresse est peut-être incomplète, ou la page n’existe pas encore.
        </p>
        <div className="mt-5">
          <Link href="/" className={classeLienSortie}>
            Revenir au catalogue
          </Link>
        </div>
      </Etat>
    </div>
  );
}
