"use client";

import { useEffect } from "react";

// Donne le focus à un élément (tabIndex={-1}) une seule fois, au montage : le titre du livre
// qu'on vient de créer, pour qu'un lecteur d'écran sache où il est arrivé.
export function FocusAuMontage({ id }: { id: string }) {
  useEffect(() => {
    document.getElementById(id)?.focus({ preventScroll: true });
  }, [id]);
  return null;
}
