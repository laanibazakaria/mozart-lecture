import type { KafkaOptions } from '@nestjs/microservices';
import { ServeurKafka } from './serveur-kafka.js';

/** Accès aux membres protégés de ServerKafka, sans connexion à Kafka. */
class ServeurEssai extends ServeurKafka {
  get reglages(): NonNullable<KafkaOptions['options']> {
    return this.options;
  }

  get groupe(): string {
    return this.groupId;
  }

  brancher(consommateur: unknown): void {
    this.consumer = consommateur as NonNullable<typeof this.consumer>;
    this.registerConsumerEventListeners();
  }
}

describe('ServeurKafka', () => {
  it('garde exactement le groupe du contrat', () => {
    expect(new ServeurEssai(['k:1'], vi.fn()).groupe).toBe('traitement');
  });

  it('ne valide jamais un offset à la place du gestionnaire', () => {
    const { reglages } = new ServeurEssai(['k:1'], vi.fn());
    expect(reglages.run).toEqual({ autoCommit: false });
  });

  it('lit les messages publiés avant le premier démarrage, sans créer de topic', () => {
    const { reglages } = new ServeurEssai(['k:1'], vi.fn());
    expect(reglages.subscribe).toEqual({ fromBeginning: true });
    expect(reglages.consumer?.allowAutoTopicCreation).toBe(false);
    expect(reglages.producer?.allowAutoTopicCreation).toBe(false);
  });

  it('confie son consommateur à la surveillance', () => {
    const surveiller = vi.fn();
    const consommateur = { on: vi.fn(), events: {} };
    new ServeurEssai(['k:1'], surveiller).brancher(consommateur);
    expect(surveiller.mock.calls).toEqual([[consommateur]]);
  });
});
