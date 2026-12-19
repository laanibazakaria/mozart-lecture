"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type LienNavigationProps = {
  href: string;
  children: React.ReactNode;
};

// Lien de l'en-tête : marque la page courante pour les lecteurs d'écran
// (aria-current) et visuellement (soulignement orange).
export function LienNavigation({ href, children }: LienNavigationProps) {
  const chemin = usePathname();
  const actif = href === "/" ? chemin === "/" : chemin.startsWith(href);

  return (
    <Link
      href={href}
      aria-current={actif ? "page" : undefined}
      className={cn(
        "relative inline-flex h-10 items-center rounded-md px-3 text-sm font-medium",
        "text-bandeau-foreground/85 transition-colors hover:bg-white/10 hover:text-bandeau-foreground",
        "outline-none focus-visible:ring-3 focus-visible:ring-bandeau-ring",
        "after:absolute after:inset-x-3 after:bottom-1 after:h-0.5 after:rounded-full after:bg-mise-en-avant after:opacity-0 after:transition-opacity",
        actif && "text-bandeau-foreground after:opacity-100",
      )}
    >
      {children}
    </Link>
  );
}
