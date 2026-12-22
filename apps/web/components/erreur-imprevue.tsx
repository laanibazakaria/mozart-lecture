"use client";

// Une erreur inattendue (un bogue, pas une panne de la passerelle, que chaque page affiche
// elle-même) : le contenu des error.tsx et de global-error.tsx (F6, section 7 de la charte).
// L'état de la charte (filet d'encre, titre, phrase), « Réessayer » (retry : Next.js relit et
// rend de nouveau le segment), une sortie, et la référence : le `digest` que Next.js joint à
// l'erreur en production et qui la relie au journal du serveur ; sans digest, la phrase ne
// demande pas de signaler l'erreur. Jamais le message ni la pile
// d'appels. Le focus va au titre, pour qu'un lecteur d'écran entende ce qui s'est passé.
import Link from "next/link";
import { useEffect, useTransition } from "react";
import { classeLienSortie, Etat, Reference } from "@/components/etat";
import { Button } from "@/components/ui/button";

export type ErreurImprevueProps = {
  error: unknown;
  retry: () => void;
  titre?: string;
  sortie?: { href: string; libelle: string };
};

/** Référence d'une erreur : le digest de Next.js, s'il existe. */
function referenceErreur(error: unknown): string | null {
  return error instanceof Error && "digest" in error && typeof error.digest === "string"
    ? error.digest
    : null;
}

export function ErreurImprevue({
  error,
  retry,
  titre = "Cette page n’a pas pu s’afficher",
  sortie = { href: "/", libelle: "Revenir au catalogue" },
}: ErreurImprevueProps) {
  const reference = referenceErreur(error);
  const [enCours, demarrer] = useTransition();

  const titreDocument = `${titre} · MOZART Lecture`;

  useEffect(() => {
    document.getElementById("titre-etat")?.focus();
  }, [error]);

  // Le <title> de React et celui des metadata de Next.js coexistent dans <head>, dans un
  // ordre qui varie, et les metadata d'un segment en streaming (/demandes) arrivent après le
  // montage : le titre est imposé tant que l'état est affiché (le premier <title> compte).
  useEffect(() => {
    const imposer = () => {
      if (document.title !== titreDocument) document.title = titreDocument;
    };
    imposer();
    const observateur = new MutationObserver(imposer);
    observateur.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observateur.disconnect();
  }, [titreDocument]);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 sm:pt-16 lg:px-8">
      {/* Le titre du document (React 19) : les error.tsx ne peuvent exporter de metadata. */}
      <title>{titreDocument}</title>
      <Etat niveau="h1" role="alert" className="mt-0" titre={titre}>
        {/* Signaler l'erreur n'a de sens qu'avec sa référence (le digest, absent en
            développement ou pour une erreur du navigateur). */}
        <p className="mt-3 text-muted-foreground">
          {reference
            ? "Une erreur inattendue s’est produite. Réessayez ; si elle revient, signalez-la avec sa référence."
            : "Une erreur inattendue s’est produite. Réessayez dans un instant."}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button
            type="button"
            variant="outline"
            aria-disabled={enCours || undefined}
            onClick={() => {
              if (!enCours) demarrer(() => retry());
            }}
            className="h-11 rounded-md px-5 text-[0.9375rem]"
          >
            {enCours ? "Nouvel essai…" : "Réessayer"}
          </Button>
          <Link href={sortie.href} className={classeLienSortie}>
            {sortie.libelle}
          </Link>
        </div>
        {reference && <Reference reference={reference} consigne={false} />}
      </Etat>
    </div>
  );
}
