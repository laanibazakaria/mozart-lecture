import type {
  Enveloppe,
  RequetePublique,
  RequeteSoumise,
} from '../contrats/requete.js';
import type { Requete } from './requete.entity.js';

/** La demande, telle que l'API la renvoie : sans utilisateur ni clé d'idempotence. */
export const versPublique = (r: Requete): RequetePublique => ({
  id: r.id,
  livreId: r.livreId,
  chapitre: r.chapitre,
  type: r.type,
  statut: r.statut,
  resultatId: r.resultatId,
  erreur: r.erreur,
  creeLe: r.creeLe.toISOString(),
  majLe: r.majLe.toISOString(),
});

/** Le message requete.soumise d'une demande, dans l'enveloppe du contrat. */
export const enveloppeSoumise = (
  r: Requete,
  idMessage: string,
  correlationId: string,
): Enveloppe<RequeteSoumise> => ({
  id: idMessage,
  type: 'requete.soumise',
  version: 1,
  source: 'requetes',
  time: r.creeLe.toISOString(),
  correlationId,
  data: {
    requeteId: r.id,
    utilisateurId: r.utilisateurId,
    livreId: r.livreId,
    chapitre: r.chapitre,
    type: r.type,
  },
});
