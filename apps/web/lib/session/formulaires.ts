// Formulaires de connexion et d'inscription : lecture, validation et état renvoyé à la page.
// Module pur, testé. L'interface ne valide que ce qu'imposent le contrat et le PRD (adresse
// valide, mot de passe de 8 caractères au moins, nom non vide) ; pour le reste, la réponse
// 400 de la passerelle fait foi. Le mot de passe n'est jamais renvoyé dans l'état.
import type { ErreurApi, GenreErreur } from "../api/erreur-api.ts";

export const LONGUEUR_MIN_MOT_DE_PASSE = 8;

export type ChampConnexion = "email" | "motDePasse";
export type ChampInscription = "nom" | "email" | "motDePasse";

/** Erreur de tout le formulaire, affichée en tête (401, 400 non attribuable, panne). */
export interface ErreurFormulaire {
  titre: string;
  message: string;
  /** x-request-id, seulement pour une panne : la référence à donner. */
  reference: string | null;
}

export interface EtatFormulaire<C extends string> {
  /** Numéro de l'envoi : change à chaque réponse, pour porter le focus après chacune. */
  envoi: number;
  /** Valeurs à remettre dans les champs ; jamais le mot de passe. */
  valeurs: Partial<Record<Exclude<C, "motDePasse">, string>>;
  erreurs: Partial<Record<C, string>>;
  erreur: ErreurFormulaire | null;
  /** Inscription réussie mais connexion automatique impossible. */
  compteCree?: boolean;
}

export type EtatConnexion = EtatFormulaire<ChampConnexion>;
export type EtatInscription = EtatFormulaire<ChampInscription>;

export const ETAT_INITIAL_CONNEXION: EtatConnexion = { envoi: 0, valeurs: {}, erreurs: {}, erreur: null };
export const ETAT_INITIAL_INSCRIPTION: EtatInscription = { envoi: 0, valeurs: {}, erreurs: {}, erreur: null };

export const MESSAGES = {
  emailVide: "Saisissez votre adresse électronique.",
  emailInvalide: "Saisissez une adresse électronique valide, par exemple nom@exemple.fr.",
  motDePasseVide: "Saisissez votre mot de passe.",
  motDePasseCourt: `Le mot de passe doit compter ${LONGUEUR_MIN_MOT_DE_PASSE} caractères au moins.`,
  nomVide: "Indiquez votre nom.",
  emailPris: "Un compte existe déjà avec cette adresse.",
} as const;

// Règle de l'attribut HTML type="email" (WHATWG) : le serveur juge comme le navigateur.
const ADRESSE =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

export function estAdresseValide(email: string): boolean {
  return ADRESSE.test(email);
}

/** Valeur texte d'un champ ; un fichier ou un champ absent donnent une chaîne vide. */
export function lireChamp(donnees: FormData, nom: string): string {
  const valeur = donnees.get(nom);
  return typeof valeur === "string" ? valeur : "";
}

interface ResultatValidation<C extends string, V> {
  valeurs: V;
  erreurs: Partial<Record<C, string>>;
}

export interface Identifiants {
  email: string;
  motDePasse: string;
}

export interface Inscription extends Identifiants {
  nom: string;
}

/** Connexion : adresse et mot de passe obligatoires. Pas de longueur : un ancien mot de passe reste valable. */
export function validerConnexion(donnees: FormData): ResultatValidation<ChampConnexion, Identifiants> {
  const email = lireChamp(donnees, "email").trim();
  const motDePasse = lireChamp(donnees, "motDePasse");
  const erreurs: Partial<Record<ChampConnexion, string>> = {};
  if (email === "") erreurs.email = MESSAGES.emailVide;
  else if (!estAdresseValide(email)) erreurs.email = MESSAGES.emailInvalide;
  if (motDePasse === "") erreurs.motDePasse = MESSAGES.motDePasseVide;
  return { valeurs: { email, motDePasse }, erreurs };
}

/** Inscription : nom non vide, adresse valide, mot de passe de 8 caractères au moins. */
export function validerInscription(donnees: FormData): ResultatValidation<ChampInscription, Inscription> {
  const nom = lireChamp(donnees, "nom").trim();
  const email = lireChamp(donnees, "email").trim();
  const motDePasse = lireChamp(donnees, "motDePasse");
  const erreurs: Partial<Record<ChampInscription, string>> = {};
  if (nom === "") erreurs.nom = MESSAGES.nomVide;
  if (email === "") erreurs.email = MESSAGES.emailVide;
  else if (!estAdresseValide(email)) erreurs.email = MESSAGES.emailInvalide;
  if (motDePasse.length < LONGUEUR_MIN_MOT_DE_PASSE) erreurs.motDePasse = MESSAGES.motDePasseCourt;
  return { valeurs: { nom, email, motDePasse }, erreurs };
}

export const ERREUR_IDENTIFIANTS: ErreurFormulaire = {
  titre: "L’adresse ou le mot de passe est incorrect.",
  message: "Vérifiez votre saisie, puis réessayez.",
  reference: null,
};

export const ERREUR_CHAMPS_REFUSES: ErreurFormulaire = {
  titre: "Certains champs n’ont pas été acceptés.",
  message: "Vérifiez votre saisie, puis réessayez.",
  reference: null,
};

const TITRES_PANNE: Partial<Record<GenreErreur, string>> = {
  delai: "Le service tarde à répondre.",
  injoignable: "Le service est injoignable.",
  "trop-de-requetes": "Le service est très sollicité.",
  "reponse-invalide": "Le service a répondu de façon inattendue.",
};

/** Panne ou issue imprévue : le message de l'erreur, avec sa référence. */
/** Panne de la passerelle : un titre selon sa nature, le message et la référence (aussi en F4). */
export function erreurDePanne(erreur: Pick<ErreurApi, "genre" | "messageUtilisateur" | "requestId">): ErreurFormulaire {
  return {
    titre: TITRES_PANNE[erreur.genre] ?? "Le service rencontre un problème.",
    message: erreur.messageUtilisateur,
    reference: erreur.requestId,
  };
}

type ErreurLue = Pick<ErreurApi, "genre" | "messageUtilisateur" | "requestId">;

/** Erreur de la connexion : 401 et 400 sans dire quel champ est faux, sinon une panne. */
export function erreurDeConnexion(erreur: ErreurLue): Pick<EtatConnexion, "erreurs" | "erreur"> {
  if (erreur.genre === "non-connecte") return { erreurs: {}, erreur: ERREUR_IDENTIFIANTS };
  if (erreur.genre === "requete-invalide") return { erreurs: {}, erreur: ERREUR_CHAMPS_REFUSES };
  return { erreurs: {}, erreur: erreurDePanne(erreur) };
}

/** Erreur de l'inscription : 409 sous l'adresse, 400 en tête, sinon une panne. */
export function erreurDInscription(erreur: ErreurLue): Pick<EtatInscription, "erreurs" | "erreur"> {
  if (erreur.genre === "conflit") return { erreurs: { email: MESSAGES.emailPris }, erreur: null };
  if (erreur.genre === "requete-invalide") return { erreurs: {}, erreur: ERREUR_CHAMPS_REFUSES };
  return { erreurs: {}, erreur: erreurDePanne(erreur) };
}

/** Compte créé, mais la connexion qui suit a échoué : on le dit, et on mène à la connexion. */
export function erreurApresInscription(erreur: ErreurLue): ErreurFormulaire {
  return {
    titre: "Votre compte est créé, mais la connexion a échoué.",
    message: "Connectez-vous avec votre adresse et votre mot de passe.",
    reference: erreur.genre === "non-connecte" || erreur.genre === "requete-invalide" ? null : erreur.requestId,
  };
}
