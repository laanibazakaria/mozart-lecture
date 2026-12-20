"use client";

import { useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

// Nouvel essai sans quitter la page : router.refresh() redemande la page au serveur, qui
// rappelle la passerelle. Pendant l'essai, le bouton l'annonce et reste inactif.
// À la fin de l'essai, le focus va au nouveau contenu : le premier des éléments `cible`
// présent dans la page (tous ont tabIndex={-1}). Dans le catalogue : le compte des
// résultats s'il y en a, sinon le titre de l'état affiché.
const CIBLES_CATALOGUE = ["compte-resultats", "titre-etat"] as const;

function viserNouvelEtat(cibles: string) {
  for (const id of cibles.split(" ")) {
    const element = document.getElementById(id);
    if (element) {
      element.focus();
      return;
    }
  }
}

type BoutonReessayerProps = {
  /** Identifiants des éléments à viser après l'essai, par ordre de préférence. */
  cible?: readonly string[];
};

export function BoutonReessayer({ cible = CIBLES_CATALOGUE }: BoutonReessayerProps) {
  // Une chaîne plutôt qu'un tableau : une valeur stable pour les dépendances des effets.
  const cibles = cible.join(" ");
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  const essai = useRef(false);

  // Essai encore en échec : le bouton reste monté, l'essai se termine ici.
  useEffect(() => {
    if (enCours) {
      essai.current = true;
    } else if (essai.current) {
      essai.current = false;
      viserNouvelEtat(cibles);
    }
  }, [enCours, cibles]);

  // Essai réussi : les résultats remplacent l'état d'erreur et démontent le bouton ; le focus
  // part au cadre suivant, une fois le nouveau contenu dans la page.
  // Le drapeau n'est pas un nœud du DOM : le lire au démontage est voulu.
  useEffect(() => {
    const drapeau = essai;
    return () => {
      if (drapeau.current) requestAnimationFrame(() => viserNouvelEtat(cibles));
    };
  }, [cibles]);

  return (
    <Button
      type="button"
      variant="outline"
      disabled={enCours}
      aria-disabled={enCours}
      onClick={() => demarrer(() => router.refresh())}
      className="h-11 rounded-md px-5 text-[0.9375rem]"
    >
      {enCours ? "Nouvel essai…" : "Réessayer"}
    </Button>
  );
}
