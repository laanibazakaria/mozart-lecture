import type { Metadata } from "next";
import { BarreLaterale } from "@/components/barre-laterale";
import { PiedDePage } from "@/components/pied-de-page";
import { Toaster } from "@/components/ui/sonner";
import { classePolices } from "./polices";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "MOZART Lecture",
    template: "%s · MOZART Lecture",
  },
  description:
    "Bibliothèque numérique de livres du domaine public : lire un chapitre, en obtenir le résumé ou l'écouter.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${classePolices} h-full antialiased`}
    >
      {/* Atelier : la barre latérale à gauche dès 1 024 px, en bandeau au-dessus en dessous. */}
      <body className="min-h-full lg:flex">
        {/* Lien d'évitement : visible seulement au clavier. */}
        <a
          href="#contenu"
          className="sr-only rounded-md bg-card px-4 py-2 text-sm font-medium text-foreground shadow-md focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2"
        >
          Aller au contenu
        </a>
        <BarreLaterale />
        <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
          <main id="contenu" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <PiedDePage />
        </div>
        <Toaster />
      </body>
    </html>
  );
}
