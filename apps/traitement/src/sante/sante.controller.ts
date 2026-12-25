import { Controller, Get } from '@nestjs/common';
import { HealthCheckService } from '@nestjs/terminus';
import { EtatContenu } from '../contenu/etat-contenu.js';
import { EtatKafka } from '../kafka/etat-kafka.js';

@Controller('sante')
export class SanteController {
  constructor(
    private readonly sante: HealthCheckService,
    private readonly contenu: EtatContenu,
    private readonly kafka: EtatKafka,
  ) {}

  /** 200 tant que le processus tourne, quel que soit l'état de ses dépendances. */
  @Get('vivant')
  vivant(): { statut: string } {
    return { statut: 'vivant' };
  }

  /** 200 si contenu est prêt et si le consommateur Kafka travaille, 503 sinon (Problem Details, par le filtre global). */
  @Get('pret')
  async pret(): Promise<{ statut: string }> {
    await this.sante.check([
      () => this.contenu.verifier(),
      () => this.kafka.verifier(),
    ]);
    return { statut: 'pret' };
  }
}
