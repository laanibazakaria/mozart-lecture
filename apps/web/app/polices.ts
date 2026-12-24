import { Inter, Newsreader, Space_Grotesk } from "next/font/google";

// Polices auto-hébergées par next/font (aucune requête vers Google depuis le navigateur).
// Direction Atelier : Inter pour l'interface, Space Grotesk pour les titres et la marque ;
// Newsreader reste la police des livres (texte de lecture, couvertures), avec son axe optique.
// Partagées par le layout racine et global-error.tsx, qui remplace ce layout (F6).
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-grotesk",
  subsets: ["latin", "latin-ext"],
});

/** Classes à poser sur <html> : les variables des trois polices. */
export const classePolices = `${newsreader.variable} ${inter.variable} ${spaceGrotesk.variable}`;
