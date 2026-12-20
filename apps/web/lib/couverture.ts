// Couvertures générées : le contrat ne fournit aucune image, alors chaque livre reçoit une
// couverture déterministe, calculée à partir de ses vraies données (titre et auteur).
// Fonctions pures, sans import : testées directement par Node (tests/couverture.test.mjs).

// Toiles de reliure, de la plus sombre à la plus claire (variables --toile-* de globals.css).
export const TOILES = ["encre", "petrole", "ardoise", "sarcelle", "rouille", "velin"] as const;
export type Toile = (typeof TOILES)[number];

export const COMPOSITIONS = ["filets", "cadre", "bandeau", "lettrine"] as const;
export type Composition = (typeof COMPOSITIONS)[number];

// Poids des toiles. La sarcelle, la plus claire des toiles sombres et la plus vive, revient
// moins souvent (elle couvrait 7 livres sur 12 d'une page) ; le vélin aussi, pour rester un
// contrepoint clair.
export const POIDS_TOILES: Readonly<Record<Toile, number>> = {
  encre: 3,
  petrole: 3,
  ardoise: 3,
  sarcelle: 2,
  rouille: 3,
  velin: 2,
};

// Poids des compositions. Le bandeau, la plus chargée (un aplat en travers du titre), revient
// moins souvent : à poids égaux, il couvrait 11 livres sur 33, et 7 sur 12 sur une page.
export const POIDS_COMPOSITIONS: Readonly<Record<Composition, number>> = {
  filets: 3,
  cadre: 3,
  bandeau: 2,
  lettrine: 3,
};

// Tirage pondéré : n, entier naturel, choisit un élément selon les poids.
function tirer<T extends string>(n: number, elements: readonly T[], poids: Readonly<Record<T, number>>): T {
  const total = elements.reduce((somme, e) => somme + poids[e], 0);
  let reste = n % total;
  for (const e of elements) {
    reste -= poids[e];
    if (reste < 0) return e;
  }
  return elements[0];
}

// Brassage final de MurmurHash3 : chaque bit de l'empreinte dépend de tous les autres, si
// bien que ses deux moitiés de 16 bits sont indépendantes.
function brasser(h: number): number {
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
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
  const h = brasser(empreinte(`${livre.titre.trim()}|${livre.auteur.trim()}`));
  // Toile et composition viennent de deux moitiés différentes de l'empreinte.
  const toile = tirer(h & 0xffff, TOILES, POIDS_TOILES);
  const composition = tirer(h >>> 16, COMPOSITIONS, POIDS_COMPOSITIONS);
  return {
    toile,
    composition,
    ton: toile === "velin" ? "clair" : "sombre",
    tailleTitre: tailleTitre(livre.titre),
    initiale: initiale(livre.titre),
  };
}
