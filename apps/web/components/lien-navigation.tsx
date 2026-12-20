"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type LienNavigationProps = {
  href: string;
  children: React.ReactNode;
};

// Lien de l'en-tête. La page courante est signalée par aria-current, par l'encre pleine
// et une graisse plus forte, et par un trait orange : jamais par la seule couleur.
export function LienNavigation({ href, children }: LienNavigationProps) {
  const chemin = usePathname();
  const actif = href === "/" ? chemin === "/" : chemin.startsWith(href);

  return (
    <Link
      href={href}
      aria-current={actif ? "page" : undefined}
      className={cn(
        "relative inline-flex h-11 items-center rounded-sm text-[0.9375rem] sm:h-10 sm:px-3",
        "text-muted-foreground transition-colors hover:text-foreground",
        "after:absolute after:inset-x-0 after:bottom-1.5 after:h-0.5 after:bg-mise-en-avant after:opacity-0 after:transition-opacity sm:after:inset-x-3 sm:after:bottom-1",
        actif && "font-semibold text-foreground after:opacity-100",
      )}
    >
      {children}
    </Link>
  );
}
