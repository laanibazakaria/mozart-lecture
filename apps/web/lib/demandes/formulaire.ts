// Formulaire d'une demande (résumé ou audio d'un chapitre) : lecture, validation et état
// renvoyé à la page. Module pur, testé par node --test.
// Les champs sont cachés, donc venus du client : ils sont tous revalidés ici, avant l'appel.
// La clé d'idempotence est créée par le serveur au rendu du formulaire, jamais au clic.
import type { ErreurApi } from "../api/erreur-api.ts";
import type { CorpsRequete } from "../api/types.ts";
import { estTypeRequete, estUuid } from "../api/validation.ts";
import { erreurDePanne, lireChamp, type ErreurFormulaire } from "../session/formulaires.ts";

/** Nouvelle clé d'idempotence, une par formulaire affiché. */
export function nouvelleCle(): string {
  return crypto.randomUUID();
}

export interface EtatDemande {
  /** Numéro de l'envoi : change à chaque réponse, pour porter le focus sur l'erreur. */
  envoi: number;
  /** Instant de la réponse (ms) : des deux formulaires d'un chapitre, la plus récente s'affiche. */
  instant?: number;
  erreur: ErreurFormulaire | null;
  /** Le jeton a été refusé (401) : l'erreur propose de se connecter. */
  connexion?: boolean;
}

export const ETAT_INITIAL_DEMANDE: EtatDemande = { envoi: 0, erreur: null };

export type DemandeLue = { ok: true; corps: CorpsRequete; cle: string } | { ok: false };

/** Chapitre : un entier >= 1, écrit sans zéro de tête ni signe (« 2 », pas « 02 » ni « 2.0 »). */
const CHAPITRE = /^[1-9]\d{0,5}$/;

/** Lit et valide les champs cachés : livreId (UUID), chapitre, type, cle (UUID). */
export function lireDemande(donnees: FormData): DemandeLue {
  const livreId = lireChamp(donnees, "livreId");
  const chapitre = lireChamp(donnees, "chapitre");
  const type = lireChamp(donnees, "type");
  const cle = lireChamp(donnees, "cle");
  if (!estUuid(livreId) || !CHAPITRE.test(chapitre) || !estTypeRequete(type) || !estUuid(cle)) {
    return { ok: false };
  }
  return { ok: true, corps: { livreId, chapitre: Number(chapitre), type }, cle };
}

/** Champs falsifiés ou abîmés : rien n'est envoyé à la passerelle. */
export const ERREUR_DEMANDE_ILLISIBLE: ErreurFormulaire = {
  titre: "La demande n’a pas pu être envoyée.",
  message: "Rechargez la page, puis réessayez.",
  reference: null,
};

export const ERREUR_SESSION_EXPIREE: ErreurFormulaire = {
  titre: "Votre session a expiré.",
  message: "Connectez-vous de nouveau pour envoyer cette demande.",
  reference: null,
};

export const ERREUR_DEMANDE_REFUSEE: ErreurFormulaire = {
  titre: "La demande n’a pas été acceptée.",
  message: "Rechargez la page, puis réessayez.",
  reference: null,
};

type ErreurLue = Pick<ErreurApi, "genre" | "messageUtilisateur" | "requestId">;

/** Erreur d'une demande : 401 (se connecter), 400 (refusée), sinon une panne avec sa référence. */
export function erreurDeDemande(erreur: ErreurLue): Pick<EtatDemande, "erreur" | "connexion"> {
  if (erreur.genre === "non-connecte") return { erreur: ERREUR_SESSION_EXPIREE, connexion: true };
  if (erreur.genre === "requete-invalide") return { erreur: ERREUR_DEMANDE_REFUSEE };
  return { erreur: erreurDePanne(erreur) };
}

/** Adresse de /demandes après l'envoi : la demande envoyée y est désignée. */
export function adresseApresDemande(id: string): string {
  return `/demandes?nouvelle=${encodeURIComponent(id)}`;
}
