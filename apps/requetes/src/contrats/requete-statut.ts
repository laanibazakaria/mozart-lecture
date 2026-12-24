// Recopié de docs/contrats/evenements.md : requete.statut, version 1.
import { estUuid } from '../commun/uuid.js';
import type { StatutRequete } from './requete.js';

/** Ce que requetes retient de l'événement. */
export interface StatutRecu {
  /** Identifiant du message, dans l'enveloppe. */
  id: string;
  requeteId: string;
  statut: Exclude<StatutRequete, 'en_attente'>;
  resultatId: string | null;
  erreur: string | null;
}

/** Identifiant MongoDB : 24 caractères hexadécimaux. */
const ID_MONGO = /^[0-9a-f]{24}$/;
/** Au-delà, le message d'erreur est coupé : il est montré tel quel à l'étudiant. */
export const ERREUR_MAX = 500;
const ERREUR_PAR_DEFAUT = 'Le traitement a échoué.';

/**
 * Contrôle un message reçu : renvoie l'événement, ou la raison du refus. La raison ne cite
 * pas le contenu du message. Un champ en plus est accepté : le contrat peut en ajouter.
 */
export function lireRequeteStatut(message: unknown): StatutRecu | string {
  // Nest laisse en texte un JSON illisible.
  if (!estObjet(message)) return 'JSON illisible, ou qui n’est pas un objet';
  const { id, type, version, data } = message;
  if (!estUuid(id)) return '« id » : UUID attendu';
  if (type !== 'requete.statut') return '« type » : requete.statut attendu';
  if (version !== 1) return '« version » : seule la version 1 est connue';
  if (!estObjet(data)) return '« data » : objet attendu';
  const { requeteId, statut, resultatId, erreur } = data;
  if (!estUuid(requeteId)) return '« data.requeteId » : UUID attendu';

  switch (statut) {
    case 'en_cours':
      return { id, requeteId, statut, resultatId: null, erreur: null };
    case 'termine':
      if (typeof resultatId !== 'string' || !ID_MONGO.test(resultatId)) {
        return '« data.resultatId » : identifiant MongoDB attendu pour « termine »';
      }
      return { id, requeteId, statut, resultatId, erreur: null };
    case 'echec':
      return {
        id,
        requeteId,
        statut,
        resultatId: null,
        erreur: messageErreur(erreur),
      };
    default:
      return '« data.statut » : en_cours, termine ou echec attendu';
  }
}

/**
 * Caractères de contrôle, sauf la tabulation et les fins de ligne. PostgreSQL refuse le
 * caractère nul dans un texte (22021) : gardé, il ferait relire le message sans fin.
 */
const estControle = (code: number): boolean =>
  (code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d) ||
  code === 0x7f;

/** Parcourt les unités UTF-16 : un emoji (deux unités) n'est jamais coupé. */
function sansControles(texte: string): string {
  let propre = '';
  for (let i = 0; i < texte.length; i += 1) {
    if (!estControle(texte.charCodeAt(i))) propre += texte[i];
  }
  return propre;
}

/** Le contrat donne un texte pour « echec » ; sans lui, la demande échoue quand même. */
function messageErreur(erreur: unknown): string {
  const texte = typeof erreur === 'string' ? sansControles(erreur).trim() : '';
  if (texte === '') return ERREUR_PAR_DEFAUT;
  return texte.length > ERREUR_MAX
    ? `${texte.slice(0, ERREUR_MAX - 1)}…`
    : texte;
}

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
