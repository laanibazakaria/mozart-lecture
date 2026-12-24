import type { CSSProperties, ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Briques des squelettes (F6, section 7 de la charte) : la forme exacte du contenu final,
// sans saut de mise en page. Règle : un texte connu d'avance (titre de page, libellé, aide)
// reste un vrai texte, à sa vraie taille ; seule une donnée de la passerelle devient une
// barre. Un bloc dont seule la largeur dépend du texte (un bouton) prend la taille de ce
// texte, rendu invisible dedans.

/** Voile des barres : l'encre à 7 % (9 % la nuit), jamais un gris étranger à la palette. */
export const VOILE = "bg-foreground/[0.07] dark:bg-foreground/[0.09]";

type BarreProps = { className?: string; style?: CSSProperties; children?: ReactNode };

/** Une barre de squelette au voile de la charte. */
export function Barre({ className, style, children }: BarreProps) {
  return (
    <Skeleton className={cn("rounded-sm", VOILE, className)} style={style}>
      {children}
    </Skeleton>
  );
}

/**
 * Enveloppe d'un squelette : une annonce pour les lecteurs d'écran, le reste caché
 * (aria-hidden), pour ne pas lire des libellés de champs qui ne sont pas encore là.
 */
export function ZoneChargement({
  annonce,
  className,
  children,
}: {
  annonce: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{annonce}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

/** Un champ de formulaire (components/session/champ.tsx) : libellé réel, champ en barre. */
export function ChampSquelette({
  libelle,
  aide,
  hauteur = "h-11",
}: {
  libelle: string;
  aide?: string;
  /** Hauteur du champ : h-11 (44 px), ou celle d'une zone de texte. */
  hauteur?: string;
}) {
  return (
    <div className="champ">
      <p className="mb-2 text-[0.9375rem] leading-snug font-medium">{libelle}</p>
      <Barre className={cn("w-full rounded-lg", hauteur)} />
      {aide && <p className="champ-aide">{aide}</p>}
    </div>
  );
}

/** Le bouton d'envoi (BoutonEnvoi) : sa taille exacte, son libellé invisible. */
export function BoutonSquelette({ libelle, className }: { libelle: string; className?: string }) {
  return (
    <Barre
      className={cn(
        "bouton-squelette mt-7 flex h-11 w-full items-center justify-center rounded-lg px-6 text-[0.9375rem] font-medium sm:inline-flex sm:w-auto",
        className,
      )}
    >
      <span className="invisible">{libelle}</span>
    </Barre>
  );
}

/** Un colophon (fiche publique, fiche de travail) : termes et valeurs en barres. */
export function ColophonSquelette({ termes, className }: { termes: number; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-x-8 gap-y-4 border-y border-border py-4 sm:gap-x-10", className)}>
      {Array.from({ length: termes }, (_, i) => (
        <div key={i}>
          {/* Capitales (12 px, interligne 1 rem) puis valeur de 15 px (interligne 1,6). */}
          <div className="flex h-4 items-center">
            <Barre className="h-3 w-14" />
          </div>
          <div className="mt-1 flex h-[1.5rem] items-center">
            <Barre className="h-4" style={{ width: `${4 + (i % 3) * 1.5}rem` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Un texte voilé : le texte, transparent, sur le voile, ligne par ligne
 * (box-decoration-clone). Pour une phrase dont la forme est connue mais pas le choix exact
 * (elle dépend de l'adresse) : les barres tombent aux mêmes coupures que le texte final.
 * Caché aux lecteurs d'écran : un texte transparent n'est pas une information.
 */
export function TexteVoile({ children }: { children: ReactNode }) {
  return (
    <span aria-hidden="true" className={cn("rounded-sm box-decoration-clone text-transparent select-none", VOILE)}>
      {children}
    </span>
  );
}

/**
 * Le titre d'un livre en barres, à l'interligne exact de son titre réel (`className` donne
 * sa taille). Deux lignes sous 1 024 px, où la plupart des titres se coupent ; une au-dessus.
 */
export function TitreSquelette({ className }: { className: string }) {
  return (
    <div className={className}>
      <Barre className="inline-block h-[0.75em] w-[min(100%,11ch)] align-middle" />
      <br className="lg:hidden" />
      <Barre className="inline-block h-[0.75em] w-[min(70%,7ch)] align-middle lg:hidden" />
    </div>
  );
}
