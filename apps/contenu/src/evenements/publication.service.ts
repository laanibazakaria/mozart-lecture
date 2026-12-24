import { randomUUID } from 'node:crypto';
import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationShutdown,
} from '@nestjs/common';
import type { ClientKafkaProxy } from '@nestjs/microservices';
import { lastValueFrom, timeout } from 'rxjs';
import { idRequeteCourante } from '../commun/contexte-requete.js';
import {
  TOPIC_CONTENU_IMPORTE,
  type ContenuImporte,
  type Enveloppe,
} from '../contrats/contenu.js';

export const CLIENT_KAFKA = Symbol('CLIENT_KAFKA');

/** Au-delà, la publication est un échec : l'import répond 503 au lieu d'attendre. */
const DELAI_PUBLICATION_MS = 5000;

/** Publie les événements de contenu sur Kafka, dans l'enveloppe du contrat. */
@Injectable()
export class PublicationService implements OnApplicationShutdown {
  private readonly journal = new Logger(PublicationService.name);

  constructor(@Inject(CLIENT_KAFKA) private readonly kafka: ClientKafkaProxy) {}

  /**
   * contenu.importe, avec la clé livreId : les imports d'un même livre restent dans
   * l'ordre, sur la même partition. Le correlationId reprend le x-request-id de la
   * requête HTTP, aussi copié dans l'en-tête Kafka.
   */
  async publierContenuImporte(donnees: ContenuImporte): Promise<void> {
    const correlationId = idRequeteCourante() ?? randomUUID();
    const enveloppe: Enveloppe<ContenuImporte> = {
      id: randomUUID(),
      type: 'contenu.importe',
      version: 1,
      source: 'contenu',
      time: new Date().toISOString(),
      correlationId,
      data: donnees,
    };
    await lastValueFrom(
      this.kafka
        .emit(TOPIC_CONTENU_IMPORTE, {
          key: donnees.livreId,
          value: JSON.stringify(enveloppe),
          headers: { 'x-request-id': correlationId },
        })
        .pipe(timeout(DELAI_PUBLICATION_MS)),
      { defaultValue: undefined },
    );
    this.journal.log(
      `contenu.importe publié pour le livre ${donnees.livreId} (message ${enveloppe.id})`,
    );
  }

  async onApplicationShutdown(): Promise<void> {
    await this.kafka.close();
  }
}
