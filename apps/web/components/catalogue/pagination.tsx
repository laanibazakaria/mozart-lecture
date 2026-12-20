import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { pagesAffichees } from "@/lib/catalogue/pagination";
import { urlCatalogue, type CriteresCatalogue } from "@/lib/catalogue/parametres";
import { cn } from "@/lib/utils";

type PaginationProps = {
  criteres: CriteresCatalogue;
  nbPages: number;
};

const classeCase =
  "inline-flex h-11 min-w-11 items-center justify-center rounded-sm px-2 text-[0.9375rem] tabular-nums transition-colors";

// Pagination du catalogue : des liens, la page courante marquée par aria-current, l'encre
// pleine et le filet orange. En mobile, seulement « Précédente », la position et « Suivante ».
export function Pagination({ criteres, nbPages }: PaginationProps) {
  if (nbPages <= 1) return null;
  const { page } = criteres;
  const vers = (n: number) => urlCatalogue({ ...criteres, page: n });

  const fleche = (sens: "precedente" | "suivante") => {
    const cible = sens === "precedente" ? page - 1 : page + 1;
    const libelle = sens === "precedente" ? "Précédente" : "Suivante";
    const Icone = sens === "precedente" ? ChevronLeft : ChevronRight;
    const contenu = (
      <>
        {sens === "precedente" && <Icone aria-hidden="true" className="size-4" />}
        <span>{libelle}</span>
        {sens === "suivante" && <Icone aria-hidden="true" className="size-4" />}
      </>
    );
    const classe = cn(classeCase, "gap-1 px-3");
    if (cible < 1 || cible > nbPages) {
      return (
        <span aria-disabled="true" className={cn(classe, "text-muted-foreground/60")}>
          {contenu}
        </span>
      );
    }
    return (
      <Link href={vers(cible)} rel={sens === "precedente" ? "prev" : "next"} className={cn(classe, "hover:bg-accent")}>
        {contenu}
      </Link>
    );
  };

  return (
    <nav aria-label="Pagination" className="mt-16 border-t border-border pt-6">
      <div className="flex items-center justify-between gap-2">
        {fleche("precedente")}
        <p className="whitespace-nowrap text-[0.9375rem] text-muted-foreground sm:hidden">
          Page {page} sur {nbPages}
        </p>
        <ol className="hidden items-center gap-1 sm:flex">
          {pagesAffichees(page, nbPages).map((element, i) =>
            element === "ellipse" ? (
              <li key={`ellipse-${i}`} aria-hidden="true" className="px-1 text-muted-foreground">
                …
              </li>
            ) : (
              <li key={element}>
                <Link
                  href={vers(element)}
                  aria-label={`Page ${element}`}
                  aria-current={element === page ? "page" : undefined}
                  className={cn(
                    classeCase,
                    "relative after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:bg-mise-en-avant after:opacity-0",
                    element === page
                      ? "font-semibold text-foreground after:opacity-100"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  {element}
                </Link>
              </li>
            ),
          )}
        </ol>
        {fleche("suivante")}
      </div>
    </nav>
  );
}
