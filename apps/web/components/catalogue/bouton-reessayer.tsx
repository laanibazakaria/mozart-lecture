"use client";

import { useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

// Nouvel essai sans quitter la page : router.refresh() redemande la page au serveur, qui
// rappelle la passerelle. Pendant l'essai, le bouton l'annonce et reste inactif.
// À la fin de l'essai, le focus va au nouveau contenu : le compte des résultats s'il y en a,
// sinon le titre de l'état affiché (les deux ont tabIndex={-1}).
function viserNouvelEtat() {
  const cible = document.getElementById("compte-resultats") ?? document.getElementById("titre-etat");
  cible?.focus();
}

export function BoutonReessayer() {
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  const essai = useRef(false);

  // Essai encore en échec : le bouton reste monté, l'essai se termine ici.
  useEffect(() => {
    if (enCours) {
      essai.current = true;
    } else if (essai.current) {
      essai.current = false;
      viserNouvelEtat();
    }
  }, [enCours]);

  // Essai réussi : les résultats remplacent l'état d'erreur et démontent le bouton ; le focus
  // part au cadre suivant, une fois le nouveau contenu dans la page.
  // Le drapeau n'est pas un nœud du DOM : le lire au démontage est voulu.
  useEffect(() => {
    const drapeau = essai;
    return () => {
      if (drapeau.current) requestAnimationFrame(viserNouvelEtat);
    };
  }, []);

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
