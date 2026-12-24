import Link from "next/link";
import { cn } from "@/lib/utils";

type MarqueProps = {
  className?: string;
};

// La marque MOZART Lecture (direction Atelier) : « mozart » en Space Grotesk gras, puis
// « lecture » en graisse normale. Couleur héritée : claire dans la barre latérale pétrole.
export function Marque({ className }: MarqueProps) {
  return (
    <Link
      href="/"
      aria-label="MOZART Lecture, accueil"
      className={cn(
        "inline-flex items-baseline gap-[0.22em] rounded-md font-heading text-[1.375rem] leading-none tracking-[-0.01em] whitespace-nowrap",
        className,
      )}
    >
      <span className="font-semibold">mozart</span>
      <span className="font-normal opacity-85">lecture</span>
    </Link>
  );
}
