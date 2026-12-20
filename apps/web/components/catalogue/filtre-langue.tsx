import Link from "next/link";
import { urlCatalogue } from "@/lib/catalogue/parametres";
import { languesDuFiltre, libelleLangue } from "@/lib/langues";
import { cn } from "@/lib/utils";

type FiltreLangueProps = {
  q: string | null;
  langue: string | null;
};

const classeLien = (actif: boolean) =>
  cn(
    "relative inline-flex h-11 items-center rounded-sm px-1 text-[0.9375rem] sm:h-9",
    "text-muted-foreground transition-colors hover:text-foreground",
    "after:absolute after:inset-x-1 after:bottom-1.5 after:h-0.5 after:bg-mise-en-avant after:opacity-0 sm:after:bottom-0.5",
    actif && "font-semibold text-foreground after:opacity-100",
  );

// Filtre de langue en liens : chaque choix est une URL, garde la recherche et repart de la
// page 1. Le choix actif porte aria-current, l'encre pleine et le filet orange.
export function FiltreLangue({ q, langue }: FiltreLangueProps) {
  const choix = [
    { code: null, libelle: "Toutes" },
    ...languesDuFiltre(langue).map((code) => ({ code, libelle: libelleLangue(code) })),
  ];
  return (
    <nav aria-labelledby="titre-filtre-langue" className="flex flex-wrap items-center gap-x-4">
      <span id="titre-filtre-langue" className="capitales text-muted-foreground">
        Langue
      </span>
      <ul className="flex flex-wrap items-center gap-x-3">
        {choix.map(({ code, libelle }) => {
          const actif = code === langue;
          return (
            <li key={code ?? "toutes"}>
              <Link
                href={urlCatalogue({ q, langue: code })}
                aria-current={actif ? "page" : undefined}
                className={classeLien(actif)}
              >
                {libelle}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
