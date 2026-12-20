"use client";

import { useEffect, useSyncExternalStore } from "react";

// Annonce des résultats aux lecteurs d'écran. La zone role="status" vit dans la page, hors du
// Suspense : elle existe avant l'arrivée des résultats, donc chaque changement de son texte
// est annoncé. Les résultats, rendus plus tard dans le Suspense, y publient leur phrase.
let texteCourant = "";
const abonnes = new Set<() => void>();

function publier(texte: string) {
  if (texte === texteCourant) return;
  texteCourant = texte;
  for (const prevenir of abonnes) prevenir();
}

function sAbonner(prevenir: () => void) {
  abonnes.add(prevenir);
  return () => {
    abonnes.delete(prevenir);
  };
}

export function ZoneAnnonce() {
  const texte = useSyncExternalStore(sAbonner, () => texteCourant, () => "");
  return (
    <p role="status" id="annonce-catalogue" className="sr-only">
      {texte}
    </p>
  );
}

// Publie « texte » dans la zone d'annonce ; ne rend rien.
export function Annoncer({ texte }: { texte: string }) {
  useEffect(() => {
    publier(texte);
  }, [texte]);
  return null;
}
