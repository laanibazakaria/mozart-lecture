/**
 * Messages lus par l'étudiant dans « Mes demandes » : une phrase claire, sans adresse, sans
 * nom de programme ni détail technique. La cause exacte est dans le journal.
 */
export const MESSAGES = {
  chapitreIntrouvable: 'Ce chapitre est introuvable dans ce livre.',
  demandeIllisible: "Votre demande n'a pas pu être lue. Refaites-la.",
  chapitreVide: 'Ce chapitre ne contient aucun texte.',
  indisponible:
    'Le service est momentanément indisponible. Refaites votre demande dans quelques minutes.',
  audioIndisponible:
    "La version audio n'est pas disponible pour le moment. Vous pouvez demander le résumé.",
  audioTropLong:
    'La préparation de la version audio a pris trop de temps. Refaites votre demande plus tard.',
  audioImpossible: "La version audio de ce chapitre n'a pas pu être produite.",
  interne:
    "Le traitement n'a pas abouti. Si le problème continue, prévenez votre enseignant.",
} as const;

/** Réessayer ne changerait rien : la demande passe tout de suite en « echec ». */
export class ErreurDefinitive extends Error {
  /**
   * @param messageEtudiant phrase de MESSAGES, publiée avec le statut « echec »
   * @param detail cause technique, pour le journal seulement
   */
  constructor(
    readonly messageEtudiant: string,
    detail: string,
    options?: ErrorOptions,
  ) {
    super(detail, options);
  }
}

/** Réseau, délai dépassé, réponse 5xx, machine saturée : un nouvel essai peut réussir. */
export class PannePassagere extends Error {}
