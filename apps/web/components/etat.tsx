import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Bloc d'un état de page autre que « des données à montrer » (vide, aucun résultat, erreur,
// connexion requise) : une carte (Atelier), un titre, une phrase, puis des sorties. Partagé
// par le catalogue, la fiche, le lecteur et les demandes (sections 7 et 0 de la charte).

/** Lien de sortie d'un état : souligné à l'encre, 44 px de haut en mobile. */
export const classeLienSortie =
  "inline-flex h-11 items-center rounded-sm text-[0.9375rem] font-medium text-foreground underline decoration-muted-foreground decoration-1 underline-offset-4 hover:decoration-foreground hover:decoration-2 sm:h-9";

type EtatProps = {
  titre: ReactNode;
  role?: "alert";
  /** h2 dans une page qui a déjà son titre (catalogue) ; h1 quand l'état est toute la page. */
  niveau?: "h1" | "h2";
  className?: string;
  children: ReactNode;
};

export function Etat({ titre, role, niveau = "h2", className, children }: EtatProps) {
  const Titre = niveau;
  return (
    <section
      role={role}
      aria-labelledby="titre-etat"
      className={cn(
        "max-w-xl rounded-xl border border-border bg-card p-5 sm:p-6",
        className ?? "mt-8 sm:mt-12",
      )}
    >
      <Titre
        id="titre-etat"
        tabIndex={-1}
        className={cn(
          "w-fit",
          niveau === "h1" ? "text-[1.75rem] leading-tight sm:text-[2rem]" : "text-xl sm:text-2xl",
        )}
      >
        {titre}
      </Titre>
      {children}
    </section>
  );
}

/**
 * Référence d'une erreur, à donner si le problème persiste : le `x-request-id` d'un appel à
 * la passerelle, ou le `digest` d'une erreur imprévue (F6). `consigne={false}` quand la
 * phrase de l'état demande déjà de la donner.
 */
export function Reference({ reference, consigne = true }: { reference: string; consigne?: boolean }) {
  return (
    <p className="mt-6 text-sm text-muted-foreground">
      <span className="capitales mr-2">Référence</span>
      <span className="tabular-nums text-foreground select-all">{reference}</span>
      {consigne && <span className="mt-1 block">Donnez-la si le problème persiste.</span>}
    </p>
  );
}
