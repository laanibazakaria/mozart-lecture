// Couvertures générées : le contrat ne fournit aucune image, alors chaque livre reçoit une
// couverture déterministe, calculée à partir de ses vraies données (titre et auteur).
// Fonctions pures, sans import : testées directement par Node (tests/couverture.test.mjs).

// Toiles de reliure, de la plus sombre à la plus claire (variables --toile-* de globals.css).
export const TOILES = ["encre", "petrole", "ardoise", "sarcelle", "rouille", "velin"] as const;
export type Toile = (typeof TOILES)[number];

export const COMPOSITIONS = ["filets", "cadre", "bandeau", "lettrine"] as const;
export type Composition = (typeof COMPOSITIONS)[number];

// Poids des compositions. Le bandeau, la plus chargée (un aplat en travers du titre), revient
// moins souvent : à poids égaux, il couvrait 11 livres sur 33, et 7 sur 12 sur une page.
export const POIDS_COMPOSITIONS: Readonly<Record<Composition, number>> = {
  filets: 3,
  cadre: 3,
  bandeau: 2,
  lettrine: 3,
};
const TOTAL_POIDS = COMPOSITIONS.reduce((somme, c) => somme + POIDS_COMPOSITIONS[c], 0);

function compositionDe(n: number): Composition {
  let reste = n % TOTAL_POIDS;
  for (const c of COMPOSITIONS) {
    reste -= POIDS_COMPOSITIONS[c];
    if (reste < 0) return c;
  }
  return COMPOSITIONS[0];
}

export type TailleTitre = "grand" | "moyen" | "petit";

export type Couverture = {
  toile: Toile;
  composition: Composition;
  // Le vélin est une toile claire : son texte est à l'encre, celui des autres en dorure.
  ton: "sombre" | "clair";
  tailleTitre: TailleTitre;
  initiale: string;
};

// Empreinte FNV-1a sur 32 bits des points de code, après normalisation NFC : un « é »
// composé ou décomposé donne la même couverture.
export function empreinte(texte: string): number {
  let h = 0x811c9dc5;
  for (const caractere of texte.normalize("NFC")) {
    h ^= caractere.codePointAt(0) ?? 0;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

// Trois paliers, pour qu'un titre long reste lisible et qu'un titre court tienne la page.
// Le mot le plus long compte aussi : « Middlemarch » ne doit pas être coupé en deux.
export function tailleTitre(titre: string): TailleTitre {
  const longueur = [...titre.trim()].length;
  const motLePlusLong = Math.max(0, ...titre.split(/\s+/).map((mot) => [...mot].length));
  if (longueur <= 16 && motLePlusLong <= 9) return "grand";
  if (longueur <= 34 && motLePlusLong <= 13) return "moyen";
  return "petit";
}

// Lettrine : première lettre du titre, sans l'article initial (français ou anglais).
const ARTICLE = /^(?:l['’]|(?:le|la|les|un|une|des|the|an|a)\s+)/iu;

export function initiale(titre: string): string {
  const sansArticle = titre.trim().replace(ARTICLE, "");
  const lettre = sansArticle.match(/\p{L}|\p{N}/u)?.[0] ?? titre.trim().charAt(0);
  return lettre.toLocaleUpperCase("fr");
}

// Le titre et l'auteur, et non l'identifiant : la passerelle simulée recrée ses UUID à
// chaque démarrage, et la couverture d'un livre ne doit pas changer pour autant.
export function couvertureDe(livre: { titre: string; auteur: string }): Couverture {
  const h = empreinte(`${livre.titre.trim()}|${livre.auteur.trim()}`);
  const toile = TOILES[h % TOILES.length];
  const composition = compositionDe(Math.floor(h / TOILES.length));
  return {
    toile,
    composition,
    ton: toile === "velin" ? "clair" : "sombre",
    tailleTitre: tailleTitre(livre.titre),
    initiale: initiale(livre.titre),
  };
}
