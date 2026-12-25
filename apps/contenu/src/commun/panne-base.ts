import mongoose, { mongo, MongooseError } from 'mongoose';

/** Erreurs du pilote quand MongoDB ne répond pas (réseau, serveur arrêté ou introuvable). */
const PANNES_PILOTE = [
  mongo.MongoNetworkError, // y compris le délai dépassé et la réserve vidée
  mongo.MongoServerSelectionError,
  mongo.MongoNotConnectedError,
  mongo.MongoTopologyClosedError,
  mongo.MongoServerClosedError,
  mongoose.Error.MongooseServerSelectionError,
];

/** Codes de MongoDB : arrêt en cours (91, 11600), plus de primaire (189, 10107, 13436). */
const CODES_SERVEUR = new Set([91, 189, 10107, 11600, 13436]);

/** Mongoose garde les commandes en attente de connexion, puis abandonne avec ce message. */
const ATTENTE_DEPASSEE = /buffering timed out after \d+ms$/;

/**
 * Vrai si MongoDB ne répond pas : panne passagère, donc 503. Une erreur de requête (doublon,
 * validation) est un défaut du service : elle reste un 500.
 */
export function estPanneBase(erreur: unknown): boolean {
  if (PANNES_PILOTE.some((classe) => erreur instanceof classe)) return true;
  if (erreur instanceof mongo.MongoServerError) {
    return typeof erreur.code === 'number' && CODES_SERVEUR.has(erreur.code);
  }
  if (erreur instanceof MongooseError) {
    return ATTENTE_DEPASSEE.test(erreur.message);
  }
  return false;
}
