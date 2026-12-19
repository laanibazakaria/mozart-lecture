import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { EnTete } from "@/components/en-tete";
import { PiedDePage } from "@/components/pied-de-page";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {/* Lien d'évitement : visible seulement au clavier. */}
        <a
          href="#contenu"
          className="sr-only rounded-md bg-card px-4 py-2 text-sm font-medium text-foreground shadow-md outline-none focus:not-sr-only focus:fixed focus:px-4 focus:py-2 focus:top-3 focus:left-3 focus:z-50 focus-visible:ring-3 focus-visible:ring-ring"
        >
          Aller au contenu
        </a>
        <EnTete />
        <main id="contenu" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <PiedDePage />
        <Toaster />
      </body>
    </html>
  );
}
