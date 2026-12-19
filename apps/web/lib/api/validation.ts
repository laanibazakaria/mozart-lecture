// Vérifie qu'une réponse de la passerelle a la forme du contrat avant de l'afficher.
// Module pur, testé par node --test.
import type { Livre, Page } from "./types.ts";

type Objet = Record<string, unknown>;

const estObjet = (v: unknown): v is Objet =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const estTexte = (v: unknown): v is string => typeof v === "string";
const estEntierPositif = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;

export function estLivre(valeur: unknown): valeur is Livre {
  if (!estObjet(valeur)) return false;
  return (
    estTexte(valeur.id) &&
    estTexte(valeur.titre) &&
    estTexte(valeur.auteur) &&
    estTexte(valeur.langue) &&
    (valeur.annee === null || Number.isInteger(valeur.annee)) &&
    (valeur.resume === null || estTexte(valeur.resume)) &&
    (valeur.statut === "brouillon" || valeur.statut === "disponible") &&
    estEntierPositif(valeur.nbChapitres) &&
    estEntierPositif(valeur.nbMots) &&
    estTexte(valeur.creeLe) &&
    estTexte(valeur.majLe)
  );
}

export function estPage<T>(
  valeur: unknown,
  estElement: (element: unknown) => element is T,
): valeur is Page<T> {
  if (!estObjet(valeur)) return false;
  return (
    Array.isArray(valeur.elements) &&
    valeur.elements.every(estElement) &&
    estEntierPositif(valeur.total) &&
    Number.isInteger(valeur.page) &&
    (valeur.page as number) >= 1 &&
    Number.isInteger(valeur.taille) &&
    (valeur.taille as number) >= 1
  );
}
