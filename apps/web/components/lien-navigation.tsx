"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { courantLien } from "@/lib/navigation";
import { cn } from "@/lib/utils";

type LienNavigationProps = {
  href: string;
  /** Préfixes des pages de la même section : le lien y est la section courante. */
  section?: readonly string[];
  children: React.ReactNode;
};

// Lien de l'en-tête. La page courante (aria-current="page"), ou la section courante
// (aria-current="true" : « Catalogue » sur la fiche d'un livre), est signalée par l'encre
// pleine, une graisse plus forte et un trait orange : jamais par la seule couleur.
export function LienNavigation({ href, section = [], children }: LienNavigationProps) {
  const chemin = usePathname();
  const courant = courantLien(chemin, href, section);

  return (
    <Link
      href={href}
      aria-current={courant}
      className={cn(
        "relative inline-flex h-11 items-center rounded-sm text-[0.9375rem] sm:h-10 sm:px-3",
        "text-muted-foreground transition-colors hover:text-foreground",
        "after:absolute after:inset-x-0 after:bottom-1.5 after:h-0.5 after:bg-mise-en-avant after:opacity-0 after:transition-opacity sm:after:inset-x-3 sm:after:bottom-1",
        courant && "font-semibold text-foreground after:opacity-100",
      )}
    >
      {children}
    </Link>
  );
}
