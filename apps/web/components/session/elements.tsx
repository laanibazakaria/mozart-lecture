"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Reference } from "@/components/etat";
import { Button } from "@/components/ui/button";
import type { ErreurFormulaire } from "@/lib/session/formulaires";
import { cn } from "@/lib/utils";

// Éléments communs aux formulaires de session : l'erreur de tout le formulaire, le bouton
// d'envoi et le focus après l'envoi.

/** Titre de l'erreur du formulaire : la cible du focus après l'envoi. */
export const ID_ERREUR_FORMULAIRE = "titre-erreur-formulaire";

/**
 * Erreur de tout le formulaire : un titre en rouge brique, une phrase, la référence.
 * Le focus va sur le titre seul (tabIndex={-1}), contour resserré au texte (w-fit), comme
 * le titre d'un état (section 7 de la charte).
 */
export function BlocErreur({ erreur, children }: { erreur: ErreurFormulaire; children?: ReactNode }) {
  return (
    <div className="erreur-formulaire">
      <p id={ID_ERREUR_FORMULAIRE} tabIndex={-1} className="w-fit font-medium text-destructive">
        {erreur.titre}
      </p>
      <p className="mt-1 text-[0.9375rem] text-muted-foreground">{erreur.message}</p>
      {children}
      {erreur.reference && <Reference reference={erreur.reference} />}
    </div>
  );
}

/** Bouton d'envoi : pendant l'envoi, il le dit et ignore un second clic. */
export function BoutonEnvoi({
  enCours,
  libelle,
  libelleEnCours,
}: {
  enCours: boolean;
  libelle: string;
  libelleEnCours: string;
}) {
  return (
    <>
      <Button
        type="submit"
        aria-disabled={enCours || undefined}
        onClick={(evenement) => {
          if (enCours) evenement.preventDefault();
        }}
        className={cn(
          "mt-7 h-11 w-full rounded-lg px-6 text-[0.9375rem] sm:w-auto",
          enCours && "cursor-progress hover:bg-primary",
        )}
      >
        {enCours ? libelleEnCours : libelle}
      </Button>
      <span role="status" className="sr-only">
        {enCours ? libelleEnCours : ""}
      </span>
    </>
  );
}

/**
 * Après chaque réponse (`envoi` change) : focus sur le premier champ en erreur, dans l'ordre
 * du formulaire ; à défaut, sur l'erreur de tout le formulaire.
 */
export function useFocusApresEnvoi(
  envoi: number,
  champsEnErreur: readonly string[],
  aErreurFormulaire: boolean,
) {
  const premier = champsEnErreur[0] ?? null;
  const dernierEnvoi = useRef(envoi);
  useEffect(() => {
    if (envoi === dernierEnvoi.current) return;
    dernierEnvoi.current = envoi;
    const cible = premier
      ? document.getElementById(premier)
      : aErreurFormulaire
        ? document.getElementById(ID_ERREUR_FORMULAIRE)
        : null;
    cible?.focus();
  }, [envoi, premier, aErreurFormulaire]);
}
