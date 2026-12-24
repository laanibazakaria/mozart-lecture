import type { ReactNode } from "react";

// Le haut du catalogue, partagé par la page et son loading.tsx (F6) : le titre et la phrase,
// puis les critères (recherche, puis pastilles de langue), sans filet (direction Atelier).
export function EnTeteCatalogue({ criteres }: { criteres: ReactNode }) {
  return (
    <>
      <header className="max-w-2xl">
        <h1 className="text-[1.75rem] leading-tight tracking-[-0.015em] sm:text-[2rem]">Catalogue</h1>
        <p className="mt-2 hidden text-muted-foreground sm:block">
          Des livres du domaine public, à lire chapitre par chapitre, à résumer ou à écouter.
        </p>
      </header>

      <div className="mt-5 flex flex-col gap-4 sm:mt-6 sm:gap-5">
        {criteres}
      </div>
    </>
  );
}

/** Conteneur des pages du catalogue (72 rem ; marges d'Atelier, à droite de la barre). */
export const classeConteneurCatalogue = "mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8 lg:px-10 lg:pt-10";
