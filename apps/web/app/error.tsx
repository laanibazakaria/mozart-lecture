"use client";

// Filet de sécurité pour une erreur inattendue (un bogue, pas une panne de la passerelle,
// que chaque page affiche elle-même). En production, le message est générique : seule la
// référence (digest) relie l'écran aux journaux du serveur.
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Erreur({ error, retry }: { error: unknown; retry: () => void }) {
  const reference =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 sm:pt-16 lg:px-8">
      <section
        role="alert"
        aria-labelledby="titre-erreur-inattendue"
        className="max-w-xl border-t-2 border-foreground/85 pt-6 dark:border-foreground/60"
      >
        <h1 id="titre-erreur-inattendue" className="text-[2rem] leading-tight sm:text-4xl">
          Cette page n’a pas pu s’afficher
        </h1>
        <p className="mt-3 text-muted-foreground">
          Une erreur inattendue s’est produite. Réessayez ; si elle revient, signalez-la avec
          sa référence.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => retry()}
            className="h-11 rounded-md px-5 text-[0.9375rem]"
          >
            Réessayer
          </Button>
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-sm text-[0.9375rem] font-medium underline decoration-muted-foreground decoration-1 underline-offset-4 hover:decoration-foreground hover:decoration-2"
          >
            Revenir au catalogue
          </Link>
        </div>
        {reference && (
          <p className="mt-6 text-sm text-muted-foreground">
            <span className="capitales mr-2">Référence</span>
            <span className="tabular-nums text-foreground select-all">{reference}</span>
          </p>
        )}
      </section>
    </div>
  );
}
