"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

// Champ d'un formulaire (charte, section 13) : libellé visible au-dessus, champ de 44 px,
// puis le message d'erreur ou, à défaut, l'aide, reliés au champ par aria-describedby.

/** Classes communes : 44 px, 16 px de texte (pas de zoom sur iOS), feuille, rayon de contrôle. */
export const classeChamp = cn(
  "h-11 rounded-md bg-card px-3 text-base md:text-base dark:bg-card",
  "aria-invalid:border-destructive aria-invalid:ring-0 dark:aria-invalid:border-destructive",
  "focus-visible:ring-0",
);

type ChampProps = Omit<ComponentProps<"input">, "id" | "name" | "defaultValue"> & {
  id: string;
  nom: string;
  libelle: string;
  erreur?: string;
  /** Suite du message d'erreur (un lien, par exemple), dans le même paragraphe. */
  suiteErreur?: ReactNode;
  aide?: string;
  valeur?: string;
  /** Un bouton placé dans le champ, à droite (afficher le mot de passe). */
  bouton?: ReactNode;
};

export function Champ({
  id,
  nom,
  libelle,
  erreur,
  suiteErreur,
  aide,
  valeur,
  bouton,
  className,
  ...attributs
}: ChampProps) {
  const idErreur = `${id}-erreur`;
  const idAide = `${id}-aide`;
  // L'erreur remplace l'aide : elle dit déjà ce qu'il faut faire (pas de redite).
  const aideVisible = aide && !erreur ? aide : null;
  const decrit = erreur ? idErreur : aideVisible ? idAide : "";

  return (
    <div className="champ">
      <Label htmlFor={id} className="mb-2 text-[0.9375rem] leading-snug font-medium text-foreground">
        {libelle}
      </Label>
      <div className="relative">
        <Input
          id={id}
          name={nom}
          defaultValue={valeur}
          aria-invalid={erreur ? true : undefined}
          aria-describedby={decrit || undefined}
          className={cn(classeChamp, bouton ? "pr-24" : null, className)}
          {...attributs}
        />
        {bouton}
      </div>
      {erreur && (
        <p id={idErreur} className="champ-erreur">
          {erreur}
          {suiteErreur}
        </p>
      )}
      {aideVisible && (
        <p id={idAide} className="champ-aide">
          {aideVisible}
        </p>
      )}
    </div>
  );
}

type ChampMotDePasseProps = Omit<ChampProps, "type" | "bouton" | "valeur"> & {
  /** Change à chaque envoi : le mot de passe est de nouveau masqué. */
  envoi: number;
};

/** Mot de passe, avec un bouton texte « Afficher » / « Masquer » (pas d'icône). */
export function ChampMotDePasse({ envoi, ...props }: ChampMotDePasseProps) {
  const [visible, setVisible] = useState(false);
  const [envoiVu, setEnvoiVu] = useState(envoi);
  // Après chaque envoi, le mot de passe redevient masqué (état dérivé, sans effet).
  if (envoi !== envoiVu) {
    setEnvoiVu(envoi);
    setVisible(false);
  }

  return (
    <Champ
      {...props}
      type={visible ? "text" : "password"}
      bouton={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-controls={props.id}
          aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          className="absolute inset-y-0 right-0 flex min-w-20 items-center justify-center rounded-r-md px-3 text-sm font-medium text-muted-foreground underline decoration-transparent underline-offset-4 transition-colors hover:text-foreground hover:decoration-current"
        >
          {visible ? "Masquer" : "Afficher"}
        </button>
      }
    />
  );
}
