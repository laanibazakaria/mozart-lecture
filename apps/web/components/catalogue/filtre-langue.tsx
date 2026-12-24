import Link from "next/link";
import { urlCatalogue } from "@/lib/catalogue/parametres";
import { languesDuFiltre, libelleLangue } from "@/lib/langues";
import { cn } from "@/lib/utils";

type FiltreLangueProps = {
  q: string | null;
  langue: string | null;
};

/** Pastille du filtre (Atelier) : 44 px de haut en mobile, 36 px dès 640 px. */
export const classePastille = (actif: boolean) =>
  cn(
    "inline-flex h-11 items-center rounded-full border px-4 text-[0.9375rem] transition-colors sm:h-9",
    actif
      ? "border-primary bg-primary font-semibold text-primary-foreground"
      : "border-border bg-card text-foreground hover:border-input hover:bg-accent",
  );

// Filtre de langue en pastilles-liens : chaque choix est une URL, garde la recherche et
// repart de la page 1. Le choix actif porte aria-current, le fond plein et une graisse
// plus forte : jamais la seule couleur.
export function FiltreLangue({ q, langue }: FiltreLangueProps) {
  const choix = [
    { code: null, libelle: "Toutes" },
    ...languesDuFiltre(langue).map((code) => ({ code, libelle: libelleLangue(code) })),
  ];
  return (
    <nav aria-labelledby="titre-filtre-langue" className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <span id="titre-filtre-langue" className="text-sm font-medium text-muted-foreground">
        Langue
      </span>
      <ul className="flex flex-wrap items-center gap-2">
        {choix.map(({ code, libelle }) => {
          const actif = code === langue;
          return (
            <li key={code ?? "toutes"}>
              <Link
                href={urlCatalogue({ q, langue: code })}
                aria-current={actif ? "page" : undefined}
                className={classePastille(actif)}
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
