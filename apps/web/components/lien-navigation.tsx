"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { courantLien } from "@/lib/navigation";
import { cn } from "@/lib/utils";

type LienNavigationProps = {
  href: string;
  /** Préfixes des pages de la même section : le lien y est la section courante. */
  section?: readonly string[];
  /** Icône déjà rendue (un composant ne passe pas d'un composant serveur à un client). */
  icone: React.ReactNode;
  children: React.ReactNode;
};

// Lien de la barre latérale (direction Atelier). La page courante (aria-current="page"), ou
// la section courante (aria-current="true" : « Catalogue » sur la fiche d'un livre), passe
// sur l'accent clair, en graisse forte, avec le trait orange de la position à gauche :
// jamais par la seule couleur.
export function LienNavigation({ href, section = [], icone, children }: LienNavigationProps) {
  const chemin = usePathname();
  const courant = courantLien(chemin, href, section);

  return (
    <Link
      href={href}
      aria-current={courant}
      className={cn(
        "relative flex h-11 items-center gap-3 rounded-lg px-3 text-[0.9375rem] whitespace-nowrap",
        "text-sidebar-foreground transition-colors hover:bg-white/10",
        "focus-visible:outline-sidebar-ring",
        courant &&
          "bg-sidebar-accent font-semibold text-sidebar-accent-foreground hover:bg-sidebar-accent before:absolute before:inset-y-2.5 before:left-0 before:w-1 before:rounded-r-full before:bg-mise-en-avant",
      )}
    >
      <span aria-hidden="true" className="flex size-[1.125rem] shrink-0 [&>svg]:size-full">
        {icone}
      </span>
      {children}
    </Link>
  );
}
