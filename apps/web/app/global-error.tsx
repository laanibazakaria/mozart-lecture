"use client";

// Dernier filet (F6) : une erreur dans le layout racine lui-même (l'en-tête, par exemple).
// Ce fichier remplace alors tout le document : il pose son <html>, ses styles et ses polices,
// la marque seule en guise d'en-tête, puis l'état d'erreur de la charte. Ni page blanche ni
// pile d'appels. Le thème suit le système, comme le reste du site (prefers-color-scheme).
import "./globals.css";
import { ErreurImprevue } from "@/components/erreur-imprevue";
import { classePolices } from "./polices";

export default function ErreurGlobale({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="fr" className={`${classePolices} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6 lg:px-8">
          <p className="font-serif text-[1.375rem] leading-none sm:text-2xl">
            <span className="font-semibold">MOZART</span>{" "}
            <span className="text-muted-foreground italic">Lecture</span>
          </p>
        </header>
        <main className="flex-1">
          <ErreurImprevue
            error={error}
            retry={retry}
            titre="Le site n’a pas pu s’afficher"
            sortie={{ href: "/", libelle: "Revenir à l’accueil" }}
          />
        </main>
      </body>
    </html>
  );
}
