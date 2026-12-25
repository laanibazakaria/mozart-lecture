import { randomUUID } from 'node:crypto';
import { Inject, Injectable, type OnApplicationShutdown } from '@nestjs/common';
import type { ClientKafkaProxy } from '@nestjs/microservices';
import { lastValueFrom, timeout } from 'rxjs';
import { idRequeteCourante } from '../commun/contexte-requete.js';
import {
  TOPIC_REQUETES_STATUTS,
  type Enveloppe,
  type RequeteStatut,
} from '../contrats/evenements.js';
import type { Issue } from '../traitement/traitement.service.js';

export const CLIENT_KAFKA = Symbol('CLIENT_KAFKA');
export const DELAI_ENVOI = Symbol('DELAI_ENVOI');
/**
 * Au-delà, l'envoi est un échec pour le service. KafkaJS, lui, continue d'essayer : le statut
 * peut donc partir en retard. C'est sans effet : requetes ignore un statut qui recule.
 */
export const DELAI_ENVOI_MS = 5000;

/** Publie requete.statut sur mozart.requetes.statuts. */
@Injectable()
export class PublicationStatuts implements OnApplicationShutdown {
  constructor(
    @Inject(CLIENT_KAFKA) private readonly kafka: ClientKafkaProxy,
    @Inject(DELAI_ENVOI) private readonly delaiMs: number,
  ) {}

  /** Appelé après l'arrêt du consommateur : la dernière demande a publié son statut. */
  async onApplicationShutdown(): Promise<void> {
    await this.kafka.close();
  }

  enCours(requeteId: string): Promise<void> {
    return this.publier({
      requeteId,
      statut: 'en_cours',
      resultatId: null,
      mediaId: null,
      erreur: null,
    });
  }

  /** Le statut final. Ne réussit que si Kafka a confirmé l'enregistrement du message. */
  final(requeteId: string, issue: Issue): Promise<void> {
    return this.publier(
      issue.statut === 'termine'
        ? { requeteId, ...issue, erreur: null }
        : { requeteId, resultatId: null, mediaId: null, ...issue },
    );
  }

  private async publier(data: RequeteStatut): Promise<void> {
    const id = randomUUID();
    const correlationId = idRequeteCourante() ?? id;
    const enveloppe: Enveloppe<RequeteStatut> = {
      id,
      type: 'requete.statut',
      version: 1,
      source: 'traitement',
      time: new Date().toISOString(),
      correlationId,
      data,
    };
    const envoi = this.kafka.emit(TOPIC_REQUETES_STATUTS, {
      // La clé choisit la partition : les statuts d'une demande restent dans l'ordre.
      key: data.requeteId,
      value: JSON.stringify(enveloppe),
      headers: { 'x-request-id': correlationId },
    });
    await lastValueFrom(
      envoi.pipe(
        timeout({
          each: this.delaiMs,
          with: () => {
            throw new Error(
              `statut ${data.statut} non confirmé par Kafka en ${this.delaiMs} ms`,
            );
          },
        }),
      ),
      { defaultValue: undefined },
    );
  }
}
