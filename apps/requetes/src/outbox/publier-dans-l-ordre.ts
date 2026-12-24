import type { MessageAPublier } from '../requetes/depot-requetes.js';

/**
 * Publie les messages un par un, dans l'ordre, et renvoie ceux qui sont partis. Au premier
 * échec, il s'arrête : un message ne passe jamais devant un autre resté en attente.
 */
export async function publierDansLOrdre(
  messages: MessageAPublier[],
  envoyer: (message: MessageAPublier) => Promise<void>,
  surEchec: (message: MessageAPublier, erreur: unknown) => void,
): Promise<string[]> {
  const publies: string[] = [];
  for (const message of messages) {
    try {
      await envoyer(message);
    } catch (erreur) {
      surEchec(message, erreur);
      break;
    }
    publies.push(message.id);
  }
  return publies;
}
