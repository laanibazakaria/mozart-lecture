/** L'intervalle attendu par KafkaJS (heartbeatInterval) ; Kafka exclut après 30 s. */
export const INTERVALLE_MS = 3000;

/**
 * Exécute une action longue en signalant à Kafka, toutes les 3 s, que le consommateur
 * travaille. Sans cela, Kafka l'exclurait du groupe et donnerait le message à un autre.
 *
 * Un signe refusé n'arrête pas l'action : si une instance arrive ou part, Kafka attend que la
 * demande en cours se termine. Si le consommateur est déjà exclu, c'est la validation de
 * l'offset qui échouera, et le message sera relu.
 */
export async function avecSignesDeVie<T>(
  signeDeVie: () => Promise<void>,
  surRefus: (erreur: unknown) => void,
  action: () => Promise<T>,
): Promise<T> {
  let refuse = false;
  const signaler = () => {
    signeDeVie().then(
      () => {
        refuse = false;
      },
      (erreur: unknown) => {
        // Une ligne de journal par série de refus, pas une toutes les 3 s.
        if (!refuse) surRefus(erreur);
        refuse = true;
      },
    );
  };
  signaler();
  const minuteur = setInterval(signaler, INTERVALLE_MS);
  try {
    return await action();
  } finally {
    clearInterval(minuteur);
  }
}
