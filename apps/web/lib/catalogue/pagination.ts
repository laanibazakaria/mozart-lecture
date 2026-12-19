// Pagination du catalogue. Module pur, testé par node --test.

/** Livres par page : 12 se répartit en 2, 3, 4 ou 6 colonnes sans ligne incomplète. */
export const TAILLE_PAGE = 12;

/** Nombre de pages, 1 au moins (un catalogue vide a une page, vide). */
export function nombrePages(total: number, taille: number = TAILLE_PAGE): number {
  return Math.max(1, Math.ceil(total / taille));
}

export type ElementPagination = number | "ellipse";

/**
 * Numéros à afficher : la première et la dernière page, la page courante et ses voisines.
 * Un seul numéro manquant est affiché plutôt que remplacé par une ellipse.
 * Exemple, page 5 sur 10 : 1 … 4 5 6 … 10.
 */
export function pagesAffichees(courante: number, nbPages: number): ElementPagination[] {
  const retenues = [...new Set([1, courante - 1, courante, courante + 1, nbPages])]
    .filter((n) => n >= 1 && n <= nbPages)
    .sort((a, b) => a - b);
  const resultat: ElementPagination[] = [];
  for (const n of retenues) {
    const precedente = resultat.at(-1);
    if (typeof precedente === "number") {
      if (n - precedente === 2) resultat.push(precedente + 1);
      else if (n - precedente > 2) resultat.push("ellipse");
    }
    resultat.push(n);
  }
  return resultat;
}

/** Rang du premier et du dernier livre de la page (« 13 à 24 sur 30 »), null si vide. */
export function bornesPage(
  page: number,
  total: number,
  taille: number = TAILLE_PAGE,
): { premier: number; dernier: number } | null {
  const premier = (page - 1) * taille + 1;
  if (total === 0 || premier > total) return null;
  return { premier, dernier: Math.min(page * taille, total) };
}
