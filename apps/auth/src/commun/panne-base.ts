import { QueryFailedError } from 'typeorm';

/** Codes posés par Node.js quand PostgreSQL n'est pas joignable. */
const CODES_RESEAU = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'EPIPE',
  'ETIMEDOUT',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'ENOTFOUND',
  'EAI_AGAIN',
]);

/**
 * Codes de PostgreSQL : classe 08 (connexion), 53300 (trop de connexions), 57014 (délai
 * dépassé), 57P01 à 57P03 (arrêt ou démarrage en cours).
 */
const CODES_SQL = /^(08\w{3}|53300|57014|57P0[123])$/;

/** Le pilote pg ne donne pas de code à ces erreurs : seul leur message les distingue. */
const MESSAGES_PG =
  /^(Connection terminated|Query read timeout$|timeout expired$|timeout exceeded when trying to connect$|Client (has encountered a connection error|was closed) and is not queryable$)/;

/**
 * Vrai si la base ne répond pas : panne passagère, donc 503. Une erreur de requête (syntaxe,
 * contrainte) est un défaut du service : elle reste un 500.
 */
export function estPanneBase(erreur: unknown): boolean {
  // TypeORM enveloppe l'erreur du pilote ; Node.js regroupe celles des adresses essayées.
  if (erreur instanceof QueryFailedError) {
    return estPanneBase(erreur.driverError);
  }
  if (erreur instanceof AggregateError && erreur.errors.some(estPanneBase)) {
    return true;
  }
  if (!(erreur instanceof Error)) return false;
  const code = 'code' in erreur ? String(erreur.code) : '';
  return (
    CODES_RESEAU.has(code) ||
    CODES_SQL.test(code) ||
    MESSAGES_PG.test(erreur.message)
  );
}
