// Formulaire de création d'une fiche (F5) : lecture, validation et état renvoyé à la page.
// Module pur, testé par node --test.
// L'interface ne valide que ce qu'impose le contrat : titre, auteur et langue obligatoires,
// année facultative mais entière (elle part en nombre), résumé facultatif. La passerelle
// juge du reste (longueurs…) : sa réponse 400 fait foi. Les valeurs envoyées ne sont pas
// typographiées ; seuls les blancs de début et de fin sont retirés, et la langue passe en
// minuscules (« FR » devient « fr »).
import type { ErreurApi } from "../api/erreur-api.ts";
import type { CorpsLivre } from "../api/types.ts";
import { estCodeLangue } from "../langues.ts";
import {
  ERREUR_CHAMPS_REFUSES,
  erreurDePanne,
  lireChamp,
  type ErreurFormulaire,
} from "../session/formulaires.ts";

export type ChampLivre = "titre" | "auteur" | "annee" | "langue" | "resume";

/** Ordre des champs dans le formulaire : le focus va au premier en erreur. */
export const ORDRE_CHAMPS_LIVRE: readonly ChampLivre[] = ["titre", "auteur", "annee", "langue", "resume"];

/** Langue proposée à l'ouverture du formulaire. */
export const LANGUE_PAR_DEFAUT = "fr";

export interface EtatLivre {
  /** Numéro de l'envoi : change à chaque réponse, pour porter le focus après chacune. */
  envoi: number;
  /** Valeurs à remettre dans les champs après une erreur. */
  valeurs: Partial<Record<ChampLivre, string>>;
  erreurs: Partial<Record<ChampLivre, string>>;
  erreur: ErreurFormulaire | null;
  /** Le jeton a été refusé (401) : l'erreur propose de se connecter. */
  connexion?: boolean;
}

export const ETAT_INITIAL_LIVRE: EtatLivre = { envoi: 0, valeurs: {}, erreurs: {}, erreur: null };

export const MESSAGES_LIVRE = {
  titreVide: "Indiquez le titre du livre.",
  auteurVide: "Indiquez l’auteur du livre.",
  anneeInvalide: "Saisissez l’année en chiffres, par exemple 1862.",
  langueVide: "Indiquez la langue du livre, par exemple fr.",
  langueInvalide: "Saisissez un code de langue à deux lettres, par exemple fr ou en.",
} as const;

/** Année : un entier, écrit en chiffres, signe moins admis (aucune borne : le contrat n'en fixe pas). */
const ANNEE = /^-?\d+$/;

export type LivreLu =
  | { ok: true; corps: CorpsLivre; valeurs: Record<ChampLivre, string> }
  | { ok: false; erreurs: Partial<Record<ChampLivre, string>>; valeurs: Record<ChampLivre, string> };

/** Lit et valide les champs ; le corps n'a que les champs du contrat, sans clé vide. */
export function validerLivre(donnees: FormData): LivreLu {
  const valeurs: Record<ChampLivre, string> = {
    titre: lireChamp(donnees, "titre").trim(),
    auteur: lireChamp(donnees, "auteur").trim(),
    annee: lireChamp(donnees, "annee").trim(),
    langue: lireChamp(donnees, "langue").trim().toLowerCase(),
    resume: lireChamp(donnees, "resume").trim(),
  };
  const erreurs: Partial<Record<ChampLivre, string>> = {};
  if (valeurs.titre === "") erreurs.titre = MESSAGES_LIVRE.titreVide;
  if (valeurs.auteur === "") erreurs.auteur = MESSAGES_LIVRE.auteurVide;
  const annee = Number(valeurs.annee);
  if (valeurs.annee !== "" && (!ANNEE.test(valeurs.annee) || !Number.isSafeInteger(annee))) {
    erreurs.annee = MESSAGES_LIVRE.anneeInvalide;
  }
  if (valeurs.langue === "") erreurs.langue = MESSAGES_LIVRE.langueVide;
  else if (!estCodeLangue(valeurs.langue)) erreurs.langue = MESSAGES_LIVRE.langueInvalide;
  if (Object.keys(erreurs).length > 0) return { ok: false, erreurs, valeurs };

  const corps: CorpsLivre = { titre: valeurs.titre, auteur: valeurs.auteur, langue: valeurs.langue };
  if (valeurs.annee !== "") corps.annee = annee;
  if (valeurs.resume !== "") corps.resume = valeurs.resume;
  return { ok: true, corps, valeurs };
}

export const ERREUR_SESSION_EXPIREE_LIVRE: ErreurFormulaire = {
  titre: "Votre session a expiré.",
  message: "Connectez-vous de nouveau ; vos saisies seront à refaire.",
  reference: null,
};

/** 403 de la passerelle : elle seule juge du rôle (le même message que la page refusée). */
export const ERREUR_ACCES_ENSEIGNANT: ErreurFormulaire = {
  titre: "Cet espace est réservé aux enseignants.",
  message: "Votre compte ne permet pas d’ajouter des livres au catalogue.",
  reference: null,
};

type ErreurLue = Pick<ErreurApi, "genre" | "messageUtilisateur" | "requestId">;

/** Erreur de la création : 400 (champs refusés), 401 (se connecter), 403 (rôle), sinon une panne. */
export function erreurDeCreation(erreur: ErreurLue): Pick<EtatLivre, "erreur" | "connexion"> {
  if (erreur.genre === "requete-invalide") return { erreur: ERREUR_CHAMPS_REFUSES };
  if (erreur.genre === "non-connecte") return { erreur: ERREUR_SESSION_EXPIREE_LIVRE, connexion: true };
  if (erreur.genre === "interdit") return { erreur: ERREUR_ACCES_ENSEIGNANT };
  return { erreur: erreurDePanne(erreur) };
}

/** Page de travail d'un livre ; `cree` : la fiche vient d'être créée. */
export function adresseLivreEnseignant(id: string, cree = false): string {
  return `/enseignant/livres/${encodeURIComponent(id)}${cree ? "?cree=1" : ""}`;
}

export const ADRESSE_ESPACE_ENSEIGNANT = "/enseignant/livres";
