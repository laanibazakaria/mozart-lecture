import type { ReactNode } from "react";

// Le haut du catalogue, partagé par la page et son loading.tsx (F6) : le titre, la phrase,
// puis la ligne des critères (recherche et filtre de langue), sous un filet fin.
export function EnTeteCatalogue({ criteres }: { criteres: ReactNode }) {
  return (
    <>
      <header className="max-w-2xl">
        <h1 className="text-[2rem] leading-tight sm:text-5xl">Catalogue</h1>
        <p className="mt-3 hidden text-lg text-muted-foreground sm:block">
          Des livres du domaine public, à lire chapitre par chapitre, à résumer ou à écouter.
        </p>
      </header>

      <div className="mt-4 flex flex-col gap-3 border-b border-border pb-3 sm:mt-10 sm:gap-6 sm:pb-6 lg:flex-row lg:items-end lg:justify-between">
        {criteres}
      </div>
    </>
  );
}

/** Conteneur des pages du catalogue (72 rem, marges de la charte). */
export const classeConteneurCatalogue = "mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 sm:pt-16 lg:px-8";
