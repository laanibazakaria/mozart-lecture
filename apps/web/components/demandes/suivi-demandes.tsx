"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { annonces, type Suivi } from "@/lib/demandes/statut";

// Suivi des demandes de /demandes (F4), sans rien rendre de visible hors d'une phrase :
// - toutes les 2 s, router.refresh() redemande la page au serveur, seulement tant qu'une
//   demande est en attente ou en cours (`actif`, calculé par le serveur à chaque rendu) ;
//   un rafraîchissement ne part pas tant que le précédent n'est pas fini ;
// - onglet caché : rien ne part ; à son retour, un rafraîchissement part tout de suite ;
// - la zone role="status" (aria-live polite), toujours présente, n'annonce que les
//   changements de statut entre deux rendus, jamais toute la liste ;
// - la demande qu'on vient d'envoyer (`nouvelle`) reçoit le focus, une seule fois.

export const INTERVALLE_SUIVI_MS = 2000;

type Props = {
  actif: boolean;
  suivis: Suivi[];
  /** Identifiant de titre de la demande envoyée, à viser au premier rendu. */
  cibleFocus: string | null;
};

export function SuiviDemandes({ actif, suivis, cibleFocus }: Props) {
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
    const minuterie = window.setInterval(rafraichir, INTERVALLE_SUIVI_MS);
    const surVisibilite = () => {
      if (document.visibilityState === "visible") rafraichir();
    };
    document.addEventListener("visibilitychange", surVisibilite);
    return () => {
      window.clearInterval(minuterie);
      document.removeEventListener("visibilitychange", surVisibilite);
    };
  }, [actif, router]);

  // Annonces : on compare les statuts reçus à ceux du rendu précédent, pendant le rendu
  // (état dérivé des props, sans effet), et on ne garde que la dernière phrase.
  const [precedents, setPrecedents] = useState<Suivi[] | null>(null);
  const [annonce, setAnnonce] = useState("");
  if (precedents !== suivis) {
    setPrecedents(suivis);
    const phrases = annonces(precedents, suivis);
    if (phrases.length > 0) setAnnonce(phrases.join(" "));
  }

  // Une seule fois, au montage : les rafraîchissements suivants ne déplacent pas le focus.
  const cibleInitiale = useRef(cibleFocus);
  useEffect(() => {
    const id = cibleInitiale.current;
    if (!id) return;
    const titre = document.getElementById(id);
    titre?.focus({ preventScroll: true });
    titre?.scrollIntoView({ block: "center" });
  }, []);

  return (
    <>
      <p role="status" className="sr-only">
        {annonce}
      </p>
      {actif && (
        <p className="mt-3 text-sm text-muted-foreground">
          Cette page se met à jour seule tant qu’une demande avance.
        </p>
      )}
    </>
  );
}
