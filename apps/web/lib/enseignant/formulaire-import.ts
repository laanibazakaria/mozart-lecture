// Formulaire d'import du texte d'un livre (F5) : lecture, erreurs et suivi de la
// publication. Module pur, testé par node --test.
// Le fichier est vérifié par verifierFichier() (type et taille) avant tout appel. Les champs
// cachés (livre, statut et date de la fiche au moment de l'affichage) viennent du client :
// ils sont revalidés ici. Ils servent seulement à reconnaître la publication de ce nouvel
// import, pas à décider d'un droit : la passerelle en juge.
import type { ErreurApi } from "../api/erreur-api.ts";
import type { Livre, StatutLivre } from "../api/types.ts";
import { estUuid } from "../api/validation.ts";
import { erreurDePanne, lireChamp, type ErreurFormulaire } from "../session/formulaires.ts";
import { verifierFichier } from "./fichier.ts";
import { ERREUR_ACCES_ENSEIGNANT } from "./formulaire-livre.ts";

/** Au-delà, le suivi s'arrête et dit que la publication tarde (EF-07 : « quelques secondes »). */
export const DELAI_PUBLICATION_MS = 60_000;

/** Ce que la passerelle a accepté (202), et l'état de la fiche juste avant. */
export interface ImportRecu {
  nbChapitres: number;
  nbMots: number;
  statutAvant: StatutLivre;
  majLeAvant: string;
}

export interface EtatImport {
  /** Numéro de l'envoi : change à chaque réponse (focus, remise à zéro du champ). */
  envoi: number;
  /** Erreur du champ de fichier (type, taille, 413). */
  erreurFichier: string | null;
  /** Erreur de tout le formulaire (400, 401, 403, panne). */
  erreur: ErreurFormulaire | null;
  /** Le jeton a été refusé (401) : l'erreur propose de se connecter. */
  connexion?: boolean;
  importe: ImportRecu | null;
}

export const ETAT_INITIAL_IMPORT: EtatImport = { envoi: 0, erreurFichier: null, erreur: null, importe: null };

export type ImportLu =
  | { ok: true; livreId: string; fichier: File; statutAvant: StatutLivre; majLeAvant: string }
  | { ok: false; erreurFichier: string | null; erreur: ErreurFormulaire | null };

export const ERREUR_IMPORT_ILLISIBLE: ErreurFormulaire = {
  titre: "Le texte n’a pas pu être envoyé.",
  message: "Rechargez la page, puis réessayez.",
  reference: null,
};

export const ERREUR_TEXTE_REFUSE: ErreurFormulaire = {
  titre: "Le texte n’a pas été accepté.",
  message: "Vérifiez qu’il s’agit d’un texte enregistré en UTF-8, qui contient au moins un mot.",
  reference: null,
};

export const ERREUR_SESSION_EXPIREE_IMPORT: ErreurFormulaire = {
  titre: "Votre session a expiré.",
  message: "Connectez-vous de nouveau, puis importez le fichier une nouvelle fois.",
  reference: null,
};

/** 413 de la passerelle : le fichier dépasse 2 Mo (si la vérification préalable a été contournée). */
export const MESSAGE_FICHIER_REFUSE_413 = "Le fichier dépasse la taille autorisée de 2 Mo.";

const estStatutLivre = (v: string): v is StatutLivre => v === "brouillon" || v === "disponible";

/** Lit les champs ; le fichier est vérifié (type, taille) avant tout appel. */
export function lireImport(donnees: FormData): ImportLu {
  const livreId = lireChamp(donnees, "livreId");
  const statutAvant = lireChamp(donnees, "statutAvant");
  const majLeAvant = lireChamp(donnees, "majLeAvant");
  if (!estUuid(livreId) || !estStatutLivre(statutAvant) || !Number.isFinite(Date.parse(majLeAvant))) {
    return { ok: false, erreurFichier: null, erreur: ERREUR_IMPORT_ILLISIBLE };
  }
  const brut = donnees.get("fichier");
  const fichier = typeof brut === "string" ? null : brut;
  const erreurFichier = verifierFichier(fichier);
  if (erreurFichier || !fichier) return { ok: false, erreurFichier, erreur: null };
  return { ok: true, livreId, fichier, statutAvant, majLeAvant };
}

type ErreurLue = Pick<ErreurApi, "genre" | "messageUtilisateur" | "requestId">;

/** Erreur de l'import : 400, 413 (sous le champ), 401, 403, sinon une panne avec sa référence. */
export function erreurDImport(erreur: ErreurLue): Pick<EtatImport, "erreurFichier" | "erreur" | "connexion"> {
  switch (erreur.genre) {
    case "requete-invalide":
      return { erreurFichier: null, erreur: ERREUR_TEXTE_REFUSE };
    case "trop-volumineux":
      return { erreurFichier: MESSAGE_FICHIER_REFUSE_413, erreur: null };
    case "non-connecte":
      return { erreurFichier: null, erreur: ERREUR_SESSION_EXPIREE_IMPORT, connexion: true };
    case "interdit":
      return { erreurFichier: null, erreur: ERREUR_ACCES_ENSEIGNANT };
    default:
      return { erreurFichier: null, erreur: erreurDePanne(erreur) };
  }
}

export type Publication = "aucune" | "en-cours" | "publiee" | "tarde";

/**
 * Où en est la publication du dernier import, d'après la fiche relue à chaque rendu.
 * Publiée : la fiche est disponible et, si elle l'était déjà (remplacement), elle a changé
 * depuis l'import (`majLe`). Au-delà de DELAI_PUBLICATION_MS, le suivi s'arrête : « tarde ».
 * `ecouleMs` : le temps écoulé depuis la réponse, mesuré par la seule horloge du navigateur
 * (le serveur ne date pas l'import : deux horloges ne se mélangent jamais).
 */
export function etatPublication(
  importe: ImportRecu | null,
  livre: Pick<Livre, "statut" | "majLe">,
  ecouleMs: number,
): Publication {
  if (!importe) return "aucune";
  const publiee =
    livre.statut === "disponible" && (importe.statutAvant === "brouillon" || livre.majLe !== importe.majLeAvant);
  if (publiee) return "publiee";
  return ecouleMs > DELAI_PUBLICATION_MS ? "tarde" : "en-cours";
}

/** « 3 chapitres », « 1 chapitre ». */
export function formaterChapitres(n: number): string {
  return `${new Intl.NumberFormat("fr-FR").format(n)}\u00a0${n <= 1 ? "chapitre" : "chapitres"}`;
}
