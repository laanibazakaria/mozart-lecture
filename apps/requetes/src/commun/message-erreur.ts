/**
 * Message d'une erreur, pour le journal. « localhost » a deux adresses, IPv6 et IPv4 : si
 * aucune ne répond, Node.js lève une AggregateError au message vide, qui contient les deux
 * vraies erreurs.
 */
export function messageDe(erreur: unknown): string {
  if (erreur instanceof AggregateError && erreur.message === '') {
    const causes = new Set(erreur.errors.map(messageDe));
    return [...causes].join(' ; ') || 'cause inconnue';
  }
  return erreur instanceof Error && erreur.message !== ''
    ? erreur.message
    : 'cause inconnue';
}
