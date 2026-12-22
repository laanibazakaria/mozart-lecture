import type { ReactNode } from "react";

// Page de garde de la connexion et de l'inscription (charte, section 13) : une seule colonne
// de 28 rem, alignée à gauche, à toutes les largeurs : le titre, la phrase, le formulaire
// sous le filet d'encre, puis la sortie vers l'autre page. Même conteneur et même marge
// haute que le catalogue et la page 404 (2,5 rem en mobile) : le signet ne touche pas le titre.
type PageSessionProps = {
  titre: string;
  /** Une phrase ; un texte voilé dans le squelette du loading.tsx. */
  phrase: ReactNode;
  sortie: ReactNode;
  children: ReactNode;
};

export function PageSession({ titre, phrase, sortie, children }: PageSessionProps) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-10 pb-16 sm:px-6 sm:pt-16 sm:pb-20 lg:px-8">
      <div className="max-w-[28rem]">
        <header>
          <h1 id="titre-page" className="text-[2rem] leading-tight sm:text-5xl">
            {titre}
          </h1>
          <p className="mt-3 text-[1.0625rem] text-muted-foreground sm:mt-4 sm:text-lg">{phrase}</p>
        </header>
        <div className="page-session-formulaire">{children}</div>
        <p className="page-session-sortie text-[0.9375rem] text-muted-foreground">{sortie}</p>
      </div>
    </div>
  );
}
