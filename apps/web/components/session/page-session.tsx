import type { ReactNode } from "react";

// Page de la connexion et de l'inscription (Atelier, sections 13 et 0 de la charte) : une
// carte blanche de 28 rem, centrée, qui porte le titre, la phrase et le formulaire ; la
// sortie vers l'autre page vient sous la carte.
type PageSessionProps = {
  titre: string;
  /** Une phrase ; un texte voilé dans le squelette du loading.tsx. */
  phrase: ReactNode;
  sortie: ReactNode;
  children: ReactNode;
};

export function PageSession({ titre, phrase, sortie, children }: PageSessionProps) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-16 sm:px-6 sm:pt-16 sm:pb-20 lg:px-10">
      <div className="mx-auto max-w-[28rem]">
        <div className="page-session-carte">
          <header>
            <h1 id="titre-page" className="text-[1.625rem] leading-tight tracking-[-0.015em] sm:text-[1.875rem]">
              {titre}
            </h1>
            <p className="mt-2 text-muted-foreground">{phrase}</p>
          </header>
          <div className="page-session-formulaire">{children}</div>
        </div>
        <p className="page-session-sortie text-[0.9375rem] text-muted-foreground">{sortie}</p>
      </div>
    </div>
  );
}
