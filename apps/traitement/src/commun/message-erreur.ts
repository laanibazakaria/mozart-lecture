/**
 * Message d'une erreur, pour le journal. « localhost » a deux adresses, IPv6 et IPv4 : si
 * aucune ne répond, Node.js lève une AggregateError au message vide, qui contient les deux
 * vraies erreurs. fetch, lui, dit seulement « fetch failed » : la vraie erreur est sa cause.
 */
export function messageDe(erreur: unknown): string {
  if (erreur instanceof AggregateError && erreur.message === '') {
    const causes = new Set(erreur.errors.map(messageDe));
    return [...causes].join(' ; ') || 'cause inconnue';
  }
  if (
    erreur instanceof TypeError &&
    erreur.message === 'fetch failed' &&
    erreur.cause !== undefined
  ) {
    return messageDe(erreur.cause);
  }
  return erreur instanceof Error && erreur.message !== ''
    ? erreur.message
    : 'cause inconnue';
}
