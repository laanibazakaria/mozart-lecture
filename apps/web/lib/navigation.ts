// Décision de la barre latérale (F6, D6 ; Atelier) : quel lien porte la page ou la section courante, en
// fonction du chemin et du rôle. Fonctions pures, sans import : testées directement par
// Node (tests/navigation.test.mjs) ; le rendu reste vérifié dans le navigateur.

/** Valeur d'aria-current : la page même, la section, ou rien. */
export type Courant = "page" | "true" | undefined;

/** Le chemin est le préfixe, ou une page sous lui (« /livres » contient « /livres/x »). */
export function dansChemin(chemin: string, prefixe: string): boolean {
  return chemin === prefixe || chemin.startsWith(`${prefixe}/`);
}

/** Les fiches et le lecteur font partie du catalogue. */
export const SECTION_CATALOGUE: readonly string[] = ["/livres"];
/** L'inscription fait partie de la section « Connexion ». */
export const SECTION_CONNEXION: readonly string[] = ["/inscription"];

/**
 * Lien de la barre latérale : « page » sur sa propre page (« / » seulement pour l'accueil),
 * « true » dans sa section (« Catalogue » sur une fiche), rien ailleurs.
 */
export function courantLien(chemin: string, href: string, section: readonly string[] = []): Courant {
  const page = href === "/" ? chemin === "/" : dansChemin(chemin, href);
  if (page) return "page";
  return section.some((prefixe) => dansChemin(chemin, prefixe)) ? "true" : undefined;
}

/** Les liens du compte connecté, dans l'ordre : l'espace enseignant pour un enseignant seulement. */
export function entreesMenu(role: string): { href: string; section: string; libelle: string }[] {
  const entrees = [{ href: "/demandes", section: "/demandes", libelle: "Mes demandes" }];
  if (role === "enseignant") {
    entrees.push({ href: "/enseignant/livres", section: "/enseignant", libelle: "Espace enseignant" });
  }
  return entrees;
}
