import { Injectable } from '@nestjs/common';
import {
  HealthIndicatorService,
  type HealthIndicatorResult,
} from '@nestjs/terminus';
import type { Consumer } from 'kafkajs';

/**
 * Au repos, le consommateur interroge Kafka toutes les 5 s ; pendant un traitement, il
 * envoie un signe de vie à chaque essai. Au-delà de ce délai, la liaison est perdue.
 */
const SILENCE_MAX_MS = 15_000;

/** Dit si le consommateur Kafka travaille, d'après ses propres événements. */
@Injectable()
export class EtatKafka {
  private dernierSigne: number | undefined;

  constructor(private readonly indicateurs: HealthIndicatorService) {}

  /** À appeler avant le démarrage du consommateur, pour ne manquer aucun événement. */
  suivre(consommateur: Consumer, surArretDefinitif: () => void): void {
    const { GROUP_JOIN, FETCH, HEARTBEAT, DISCONNECT, STOP, CRASH } =
      consommateur.events;
    const present = () => {
      this.dernierSigne = performance.now();
    };
    const absent = () => {
      this.dernierSigne = undefined;
    };
    consommateur.on(GROUP_JOIN, present);
    consommateur.on(FETCH, present);
    consommateur.on(HEARTBEAT, present);
    consommateur.on(DISCONNECT, absent);
    consommateur.on(STOP, absent);
    consommateur.on(CRASH, ({ payload }) => {
      absent();
      // restart : KafkaJS relance lui-même le consommateur (Kafka ou base en panne).
      if (!payload.restart) surArretDefinitif();
    });
  }

  verifier(): HealthIndicatorResult {
    const indicateur = this.indicateurs.check('kafka');
    return this.dernierSigne !== undefined &&
      performance.now() - this.dernierSigne < SILENCE_MAX_MS
      ? indicateur.up()
      : indicateur.down('aucun signe récent du consommateur');
  }
}
