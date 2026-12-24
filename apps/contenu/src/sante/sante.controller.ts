import { Controller, Get } from '@nestjs/common';
import { HealthCheckService, MongooseHealthIndicator } from '@nestjs/terminus';
import { IndicateurKafka } from './indicateur-kafka.js';

@Controller('sante')
export class SanteController {
  constructor(
    private readonly sante: HealthCheckService,
    private readonly mongo: MongooseHealthIndicator,
    private readonly kafka: IndicateurKafka,
  ) {}

  /** 200 tant que le processus tourne, quel que soit l'état des dépendances. */
  @Get('vivant')
  vivant(): { statut: string } {
    return { statut: 'vivant' };
  }

  /** 200 si MongoDB et Kafka répondent, 503 sinon (Problem Details, par le filtre global). */
  @Get('pret')
  async pret(): Promise<{ statut: string }> {
    await this.sante.check([
      () => this.mongo.pingCheck('mongodb').withTimeout('2s'),
      () => this.kafka.verifier('kafka'),
    ]);
    return { statut: 'pret' };
  }
}
