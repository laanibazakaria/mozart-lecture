// Vérification d'un fichier à importer (F5), avant tout appel : dans le navigateur, au choix
// du fichier et à l'envoi ; puis de nouveau dans la Server Action, car le navigateur peut
// être contourné. Module pur, testé par node --test ; il n'emploie que name, size et type,
// communs au File du navigateur et à celui de Node.
// La limite est celle du contrat et de la passerelle : 2 Mo comptés en octets,
// 2 × 1 024 × 1 024 = 2 097 152 (le fichier, pas l'enveloppe multipart). Le contenu (UTF-8,
// au moins un mot) n'est pas jugé ici : la passerelle répond 400.

/** 2 Mo, comme `TAILLE_MAX_FICHIER` de la passerelle : 2 097 152 octets, ce nombre compris. */
export const TAILLE_MAX_IMPORT = 2 * 1024 * 1024;

/** Types acceptés : text/plain (avec ou sans charset), ou vide (certains systèmes n'en donnent pas). */
const TYPES_ACCEPTES = new Set(["", "text/plain"]);

export interface FichierLu {
  name: string;
  size: number;
  type: string;
}

export const MESSAGES_FICHIER = {
  absent: "Choisissez un fichier texte (.txt).",
  type: "Le fichier doit être un texte au format .txt.",
} as const;

/** Le message de la limite, avec la taille du fichier refusé. */
export function messageTropGros(octets: number): string {
  return `Le fichier pèse ${formaterTaille(octets)} : la limite est de 2 Mo.`;
}

/** Message d'erreur du fichier, ou null s'il peut partir. */
export function verifierFichier(fichier: FichierLu | null | undefined): string | null {
  // Sans choix, le formulaire envoie un fichier sans nom et vide.
  if (!fichier || (fichier.name === "" && fichier.size === 0)) return MESSAGES_FICHIER.absent;
  const type = fichier.type.split(";")[0].trim().toLowerCase();
  if (!/\.txt$/i.test(fichier.name) || !TYPES_ACCEPTES.has(type)) return MESSAGES_FICHIER.type;
  if (fichier.size > TAILLE_MAX_IMPORT) return messageTropGros(fichier.size);
  return null;
}

const MIO = 1024 * 1024;
const nombre = (valeur: number) =>
  new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(valeur);

/**
 * Taille lisible, comptée comme la limite (1 Ko = 1 024 octets) : « 869 octets »,
 * « 12,4 Ko », « 2,1 Mo ». Arrondie au dixième supérieur : un fichier refusé n'affiche jamais
 * « 2 Mo » (2 097 153 octets donnent « 2,1 Mo »).
 */
export function formaterTaille(octets: number): string {
  if (octets < 1024) return `${nombre(octets)}\u00a0${octets <= 1 ? "octet" : "octets"}`;
  const enKo = octets / 1024;
  if (octets < MIO) return `${nombre(Math.ceil(enKo * 10) / 10)}\u00a0Ko`;
  return `${nombre(Math.ceil((octets / MIO) * 10) / 10)}\u00a0Mo`;
}
