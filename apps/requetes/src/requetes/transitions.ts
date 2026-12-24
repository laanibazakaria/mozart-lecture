import type { StatutRequete } from '../contrats/requete.js';

/**
 * Les statuts avancent sans jamais reculer (docs/contrats/evenements.md) :
 * en_attente → en_cours → termine ou echec. termine et echec sont finals.
 */
const RANG: Record<StatutRequete, number> = {
  en_attente: 0,
  en_cours: 1,
  termine: 2,
  echec: 2,
};

/** Vrai si le statut reçu fait avancer la demande. */
export const faitAvancer = (
  actuel: StatutRequete,
  recu: StatutRequete,
): boolean => RANG[recu] > RANG[actuel];

/** Les statuts depuis lesquels « recu » fait avancer la demande : pour l'UPDATE conditionnel. */
export const statutsPrecedents = (recu: StatutRequete): StatutRequete[] =>
  (Object.keys(RANG) as StatutRequete[]).filter((s) => faitAvancer(s, recu));
