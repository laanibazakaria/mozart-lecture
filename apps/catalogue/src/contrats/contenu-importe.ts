// Recopié de docs/contrats/evenements.md : contenu.importe, version 1.
import { estUuid } from '../commun/uuid.js';

export const TOPIC_CONTENU_IMPORTE = 'mozart.contenu.importe';

/** Ce que le catalogue retient de l'événement. */
export interface ContenuImporte {
  /** Identifiant du message, dans l'enveloppe. */
  id: string;
  livreId: string;
  nbChapitres: number;
  nbMots: number;
}

/** Plus grande valeur du type integer de PostgreSQL. */
const ENTIER_MAX = 2_147_483_647;

/**
 * Contrôle un message reçu : renvoie l'événement, ou la raison du refus. La raison ne cite
 * pas le contenu du message. Un champ en plus est accepté : le contrat peut en ajouter.
 */
export function lireContenuImporte(message: unknown): ContenuImporte | string {
  // Nest laisse en texte un JSON illisible.
  if (!estObjet(message)) return 'JSON illisible, ou qui n’est pas un objet';
  const { id, type, version, data } = message;
  if (!estUuid(id)) return '« id » : UUID attendu';
  if (type !== 'contenu.importe') return '« type » : contenu.importe attendu';
  if (version !== 1) return '« version » : seule la version 1 est connue';
  if (!estObjet(data)) return '« data » : objet attendu';
  const { livreId, nbChapitres, nbMots } = data;
  if (!estUuid(livreId)) return '« data.livreId » : UUID attendu';
  if (!estNombre(nbChapitres))
    return '« data.nbChapitres » : entier positif ou nul attendu';
  if (!estNombre(nbMots))
    return '« data.nbMots » : entier positif ou nul attendu';
  return { id, livreId, nbChapitres, nbMots };
}

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);

const estNombre = (valeur: unknown): valeur is number =>
  Number.isInteger(valeur) &&
  (valeur as number) >= 0 &&
  (valeur as number) <= ENTIER_MAX;
