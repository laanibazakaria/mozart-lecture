import { Instrument_Sans, Newsreader } from "next/font/google";

// Polices auto-hébergées par next/font (aucune requête vers Google depuis le navigateur).
// Newsreader : titres et livres, avec son axe optique ; Instrument Sans : l'interface.
// Partagées par le layout racine et global-error.tsx, qui remplace ce layout (F6).
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
});

/** Classes à poser sur <html> : les variables des deux polices. */
export const classePolices = `${newsreader.variable} ${instrumentSans.variable}`;
