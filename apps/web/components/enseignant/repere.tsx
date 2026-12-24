import Link from "next/link";
import { ChevronLeftIcon } from "lucide-react";

// Repère de l'espace enseignant (sections 15 et 0 de la charte), comme celui du lecteur : à
// gauche, « ‹ retour » ; à droite, la pastille « Étape 1 sur 2 ». Il a sa propre ligne,
// au-dessus de la page : jamais un sur-titre collé au h1.
type RepereProps = {
  retour: { href: string; libelle: string };
  etape: 1 | 2;
};

export function RepereEnseignant({ retour, etape }: RepereProps) {
  return (
    <nav aria-label="Repère" className="atelier-repere">
      <Link
        href={retour.href}
        className="-ml-2 inline-flex min-h-11 min-w-0 items-center gap-1 rounded-lg px-2 text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:min-h-9"
      >
        <ChevronLeftIcon aria-hidden="true" className="size-4 shrink-0" />
        <span className="truncate">{retour.libelle}</span>
      </Link>
      <p className="shrink-0 rounded-full bg-accent px-3 py-1 text-sm font-medium text-accent-foreground tabular-nums">
        Étape {etape} sur 2
      </p>
    </nav>
  );
}
