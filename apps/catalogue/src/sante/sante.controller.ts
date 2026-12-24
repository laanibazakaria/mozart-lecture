import { Controller, Get } from '@nestjs/common';
import { HealthCheckService, TypeOrmHealthIndicator } from '@nestjs/terminus';
import { EtatKafka } from '../kafka/etat-kafka.js';

@Controller('sante')
export class SanteController {
  constructor(
    private readonly sante: HealthCheckService,
    private readonly base: TypeOrmHealthIndicator,
    private readonly kafka: EtatKafka,
  ) {}

  /** 200 tant que le processus tourne, quel que soit l'état de ses dépendances. */
  @Get('vivant')
  vivant(): { statut: string } {
    return { statut: 'vivant' };
  }

  /** 200 si PostgreSQL et Kafka répondent, 503 sinon (Problem Details, par le filtre global). */
  @Get('pret')
  async pret(): Promise<{ statut: string }> {
    await this.sante.check([
      () => this.base.pingCheck('postgresql').withTimeout('2s'),
      () => this.kafka.verifier(),
    ]);
    return { statut: 'pret' };
  }
}
