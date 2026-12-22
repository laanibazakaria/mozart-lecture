"use client";

import { useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";

// Suivi d'un traitement en arrière-plan, sans appel du navigateur à la passerelle (F4, repris
// en F5) : router.refresh() redemande la page au serveur, qui relit l'état.
// - toutes les 2 s, seulement tant que `actif` (décidé à chaque rendu) ;
// - un rafraîchissement ne part pas tant que le précédent n'est pas fini ;
// - onglet caché : rien ne part ; à son retour, un rafraîchissement part tout de suite.
// Employé par le suivi des demandes (/demandes) et par celui d'un import (/enseignant/livres/[id]).

export const INTERVALLE_SUIVI_MS = 2000;

/** `immediat` : un premier rafraîchissement part dès l'activation, sans attendre 2 s. */
export function useRafraichissementPeriodique(actif: boolean, immediat = false) {
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  const occupe = useRef(false);

  useEffect(() => {
    occupe.current = enCours;
  }, [enCours]);

  useEffect(() => {
    if (!actif) return;
    const rafraichir = () => {
      if (document.visibilityState !== "visible" || occupe.current) return;
      occupe.current = true;
      demarrer(() => router.refresh());
    };
    if (immediat) rafraichir();
    const minuterie = window.setInterval(rafraichir, INTERVALLE_SUIVI_MS);
    const surVisibilite = () => {
      if (document.visibilityState === "visible") rafraichir();
    };
    document.addEventListener("visibilitychange", surVisibilite);
    return () => {
      window.clearInterval(minuterie);
      document.removeEventListener("visibilitychange", surVisibilite);
    };
  }, [actif, immediat, router]);
}
