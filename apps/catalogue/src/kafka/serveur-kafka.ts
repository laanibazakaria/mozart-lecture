import { ServerKafka } from '@nestjs/microservices';
import { Partitioners, type Consumer } from 'kafkajs';

/** Transport Kafka de NestJS, réglé pour le groupe « catalogue » du contrat. */
export class ServeurKafka extends ServerKafka {
  constructor(
    brokers: string[],
    private readonly surveiller: (consommateur: Consumer) => void,
  ) {
    super({
      // Sans cela, Nest ajoute « -server » au nom du groupe.
      postfixId: '',
      client: { clientId: 'catalogue', brokers },
      consumer: { groupId: 'catalogue', allowAutoTopicCreation: false },
      // Au tout premier démarrage, lire aussi les messages déjà publiés.
      subscribe: { fromBeginning: true },
      // Le gestionnaire valide lui-même l'offset, une fois le message traité.
      run: { autoCommit: false },
      // Ce service ne publie rien, mais Nest connecte toujours un producteur.
      producer: {
        allowAutoTopicCreation: false,
        idempotent: true,
        createPartitioner: Partitioners.DefaultPartitioner,
      },
    });
  }

  /** Nest l'appelle avant la connexion : aucun événement du consommateur n'est manqué. */
  protected override registerConsumerEventListeners(): void {
    super.registerConsumerEventListeners();
    // Nest décrit les types de KafkaJS dans sa propre copie ; l'objet est bien le sien.
    if (this.consumer) this.surveiller(this.consumer as unknown as Consumer);
  }
}
