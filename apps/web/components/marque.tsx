import Link from "next/link";
import { cn } from "@/lib/utils";

type MarqueProps = {
  className?: string;
};

// La marque MOZART Lecture : le nom composé en Newsreader, « Lecture » en italique.
// Le signet orange qui l'accompagne est dessiné par <Signet />, dans l'en-tête.
export function Marque({ className }: MarqueProps) {
  return (
    <Link
      href="/"
      className={cn(
        "group inline-flex items-baseline gap-1.5 rounded-sm font-serif leading-none whitespace-nowrap",
        className,
      )}
    >
      <span className="text-[1.375rem] font-semibold tracking-[0.01em] text-foreground sm:text-2xl">
        MOZART
      </span>
      <span className="text-[1.375rem] text-muted-foreground italic transition-colors group-hover:text-foreground sm:text-2xl">
        Lecture
      </span>
    </Link>
  );
}

type SignetProps = {
  className?: string;
};

// Le ruban du marque-page : il pend du filet de l'en-tête, sous le nom. Décoratif.
// Proportions de ruban (plus de trois fois plus haut que large), queue fendue en V.
export function Signet({ className }: SignetProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 10 34"
      className={cn("pointer-events-none h-8.5 w-2.5 fill-mise-en-avant sm:h-10 sm:w-3", className)}
      preserveAspectRatio="none"
    >
      <path d="M0 0H10V34L5 27L0 34Z" />
    </svg>
  );
}
