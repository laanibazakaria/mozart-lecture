// Vérifie qu'une réponse de la passerelle a la forme du contrat avant de l'afficher.
// Module pur, testé par node --test.
import type {
  Chapitre,
  ChapitreTexte,
  Import,
  Livre,
  Page,
  Requete,
  Resultat,
  Session,
  StatutRequete,
  TypeRequete,
  Utilisateur,
} from "./types.ts";

type Objet = Record<string, unknown>;

const estObjet = (v: unknown): v is Objet =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const estTexte = (v: unknown): v is string => typeof v === "string";
const estEntierNaturel = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const estEntierPositif = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 1;

/** Identifiant UUID (le contrat annonce des UUID v4 ; on accepte toute version, en minuscules ou non). */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function estUuid(valeur: string | null | undefined): valeur is string {
  return typeof valeur === "string" && UUID.test(valeur);
}

/**
 * Réponse 202 de PUT /api/v1/livres/{id}/contenu (F5) : l'Import du livre demandé (UUID
 * comparé sans tenir compte de la casse), avec des compteurs entiers.
 */
export function estImportDe(livreId: string) {
  return (valeur: unknown): valeur is Import =>
    estObjet(valeur) &&
    estTexte(valeur.livreId) &&
    valeur.livreId.toLowerCase() === livreId.toLowerCase() &&
    estEntierNaturel(valeur.nbChapitres) &&
    estEntierNaturel(valeur.nbMots);
}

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
    estEntierNaturel(valeur.nbChapitres) &&
    estEntierNaturel(valeur.nbMots) &&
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
    estEntierNaturel(valeur.total) &&
    Number.isInteger(valeur.page) &&
    (valeur.page as number) >= 1 &&
    Number.isInteger(valeur.taille) &&
    (valeur.taille as number) >= 1
  );
}

export function estChapitre(valeur: unknown): valeur is Chapitre {
  if (!estObjet(valeur)) return false;
  return estEntierPositif(valeur.numero) && estTexte(valeur.titre) && estEntierNaturel(valeur.nbMots);
}

export function estChapitreTexte(valeur: unknown): valeur is ChapitreTexte {
  return (
    estObjet(valeur) && estChapitre(valeur) && estTexte(valeur.livreId) && estTexte(valeur.texte)
  );
}

/**
 * Validateur du texte d'un chapitre précis : la réponse doit avoir la forme du contrat et
 * porter le livre et le numéro demandés (identifiant comparé sans tenir compte de la casse).
 * Un autre chapitre est une réponse hors contrat : rien ne doit s'afficher à sa place.
 */
export function estChapitreTexteDe(livreId: string, numero: number) {
  return (valeur: unknown): valeur is ChapitreTexte =>
    estChapitreTexte(valeur) &&
    valeur.livreId.toLowerCase() === livreId.toLowerCase() &&
    valeur.numero === numero;
}

/** Une liste dont chaque élément est conforme. */
export function estListe<T>(
  valeur: unknown,
  estElement: (element: unknown) => element is T,
): valeur is T[] {
  return Array.isArray(valeur) && valeur.every(estElement);
}

export function estUtilisateur(valeur: unknown): valeur is Utilisateur {
  if (!estObjet(valeur)) return false;
  return (
    estTexte(valeur.id) &&
    estTexte(valeur.email) &&
    estTexte(valeur.nom) &&
    (valeur.role === "etudiant" || valeur.role === "enseignant")
  );
}

/** Session de la connexion : un jeton non vide, une durée en secondes, l'utilisateur. */
export function estSession(valeur: unknown): valeur is Session {
  if (!estObjet(valeur)) return false;
  return (
    estTexte(valeur.jeton) &&
    valeur.jeton.length > 0 &&
    estEntierPositif(valeur.expireDans) &&
    estUtilisateur(valeur.utilisateur)
  );
}

// Demandes (F4).

export const TYPES_REQUETE: readonly TypeRequete[] = ["RESUME", "AUDIO"];
export const STATUTS_REQUETE: readonly StatutRequete[] = ["en_attente", "en_cours", "termine", "echec"];

/** Identifiant MongoDB : 24 caractères hexadécimaux (resultatId, mediaId). */
const ID_MONGO = /^[0-9a-f]{24}$/i;

export function estIdMongo(valeur: string | null | undefined): valeur is string {
  return typeof valeur === "string" && ID_MONGO.test(valeur);
}

export function estTypeRequete(valeur: unknown): valeur is TypeRequete {
  return TYPES_REQUETE.includes(valeur as TypeRequete);
}

export function estStatutRequete(valeur: unknown): valeur is StatutRequete {
  return STATUTS_REQUETE.includes(valeur as StatutRequete);
}

/**
 * Une demande conforme au contrat. Une demande terminée porte son resultatId (24 caractères
 * hexadécimaux) : sans lui, le résultat ne pourrait pas être lu.
 */
export function estRequete(valeur: unknown): valeur is Requete {
  if (!estObjet(valeur)) return false;
  const resultatValide =
    valeur.resultatId === null || (estTexte(valeur.resultatId) && estIdMongo(valeur.resultatId));
  return (
    estTexte(valeur.id) &&
    estUuid(valeur.id) &&
    estTexte(valeur.livreId) &&
    estEntierPositif(valeur.chapitre) &&
    estTypeRequete(valeur.type) &&
    estStatutRequete(valeur.statut) &&
    resultatValide &&
    (valeur.statut !== "termine" || valeur.resultatId !== null) &&
    (valeur.erreur === null || estTexte(valeur.erreur)) &&
    estTexte(valeur.creeLe) &&
    estTexte(valeur.majLe)
  );
}

/**
 * Validateur du résultat d'une demande terminée : la forme du contrat, et le résultat de
 * cette demande-là (même identifiant, même demande, même livre, même chapitre, même type).
 * Un résumé porte son texte ; un audio, son mediaId (24 caractères hexadécimaux).
 * Identifiants comparés sans tenir compte de la casse.
 */
export function estResultatDe(requete: Pick<Requete, "id" | "resultatId" | "livreId" | "chapitre" | "type">) {
  const egaux = (a: string, b: string | null) => b !== null && a.toLowerCase() === b.toLowerCase();
  return (valeur: unknown): valeur is Resultat => {
    if (!estObjet(valeur)) return false;
    const contenu =
      valeur.type === "RESUME"
        ? estTexte(valeur.texte)
        : valeur.type === "AUDIO" && estTexte(valeur.mediaId) && estIdMongo(valeur.mediaId);
    return (
      estTexte(valeur.id) &&
      egaux(valeur.id, requete.resultatId) &&
      estTexte(valeur.requeteId) &&
      egaux(valeur.requeteId, requete.id) &&
      estTexte(valeur.livreId) &&
      egaux(valeur.livreId, requete.livreId) &&
      valeur.chapitre === requete.chapitre &&
      valeur.type === requete.type &&
      contenu &&
      estTexte(valeur.creeLe)
    );
  };
}
