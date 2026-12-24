// Recopié de docs/contrats/evenements.md (enveloppe, requete.soumise et requete.statut,
// version 1).
import { estUuid } from '../commun/uuid.js';
import { TYPES_REQUETE, type Demande, type TypeRequete } from './traitement.js';

export const TOPIC_REQUETES_SOUMISES = 'mozart.requetes.soumises';
export const TOPIC_REQUETES_STATUTS = 'mozart.requetes.statuts';

/** Enveloppe commune à tous les messages Kafka de MOZART. */
export interface Enveloppe<T> {
  id: string;
  type: string;
  version: 1;
  source: string;
  time: string;
  correlationId: string;
  data: T;
}

/** data de requete.statut. */
export interface RequeteStatut {
  requeteId: string;
  statut: 'en_cours' | 'termine' | 'echec';
  /** Pour « termine ». */
  resultatId: string | null;
  /** Pour « termine », et pour un audio seulement. */
  mediaId: string | null;
  /** Pour « echec » : une phrase, lue par l'étudiant. */
  erreur: string | null;
}

/** Un message qui ne sera jamais traitable. */
export interface MessageRefuse {
  /** Pour le journal : ne cite pas le contenu du message. */
  refus: string;
  /** La demande à passer en « echec », si le message permet de la connaître. */
  requeteId: string | null;
}

/**
 * Contrôle un message requete.soumise : renvoie la demande, ou la raison du refus. Un champ en
 * plus est accepté : le contrat peut en ajouter.
 */
export function lireRequeteSoumise(message: unknown): Demande | MessageRefuse {
  // Nest laisse en texte un JSON illisible.
  if (!estObjet(message)) {
    return {
      refus: 'JSON illisible, ou qui n’est pas un objet',
      requeteId: null,
    };
  }
  const { id, type, version, data } = message;
  // Un autre événement n'a rien à dire de cette demande : il n'est que journalisé.
  if (type !== 'requete.soumise') {
    return { refus: '« type » : requete.soumise attendu', requeteId: null };
  }
  if (!estObjet(data)) {
    return { refus: '« data » : objet attendu', requeteId: null };
  }
  const { requeteId, livreId, chapitre, type: traitement } = data;
  if (!estUuid(requeteId)) {
    return { refus: '« data.requeteId » : UUID attendu', requeteId: null };
  }
  const refuser = (refus: string): MessageRefuse => ({ refus, requeteId });
  if (!estUuid(id)) return refuser('« id » : UUID attendu');
  if (version !== 1) {
    return refuser('« version » : seule la version 1 est connue');
  }
  if (!estUuid(livreId)) return refuser('« data.livreId » : UUID attendu');
  if (!estChapitre(chapitre)) {
    return refuser('« data.chapitre » : entier >= 1 attendu');
  }
  if (!estTypeRequete(traitement)) {
    return refuser('« data.type » : RESUME ou AUDIO attendu');
  }
  return { requeteId, livreId, chapitre, type: traitement };
}

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);

const estChapitre = (valeur: unknown): valeur is number =>
  Number.isSafeInteger(valeur) && (valeur as number) >= 1;

const estTypeRequete = (valeur: unknown): valeur is TypeRequete =>
  TYPES_REQUETE.some((type) => type === valeur);
