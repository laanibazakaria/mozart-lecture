import Link from "next/link";

// Repère de l'espace enseignant (section 15 de la charte), comme celui du lecteur : à gauche,
// le retour ; à droite, le folio « Étape 1 sur 2 », en capitales (une métadonnée de
// position). Il a sa propre ligne, au-dessus de la page et nettement séparé du titre (2,5 rem,
// puis 3,5 rem) : jamais un sur-titre collé au h1.
type RepereProps = {
  retour: { href: string; libelle: string };
  etape: 1 | 2;
};

export function RepereEnseignant({ retour, etape }: RepereProps) {
  return (
    <nav aria-label="Repère" className="atelier-repere">
      <Link
        href={retour.href}
        className="-ml-1 inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-sm px-1 text-[0.9375rem] text-muted-foreground hover:text-foreground sm:min-h-9"
      >
        <span aria-hidden="true">←</span>
        <span className="truncate">{retour.libelle}</span>
      </Link>
      <p className="capitales shrink-0 text-muted-foreground">Étape {etape} sur 2</p>
    </nav>
  );
}
