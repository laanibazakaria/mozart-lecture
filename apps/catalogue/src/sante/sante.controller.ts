import { Controller, Get } from '@nestjs/common';
import { HealthCheckService, TypeOrmHealthIndicator } from '@nestjs/terminus';

@Controller('sante')
export class SanteController {
  constructor(
    private readonly sante: HealthCheckService,
    private readonly base: TypeOrmHealthIndicator,
  ) {}

  /** 200 tant que le processus tourne, quel que soit l'état de la base. */
  @Get('vivant')
  vivant(): { statut: string } {
    return { statut: 'vivant' };
  }

  /** 200 si PostgreSQL répond, 503 sinon (Problem Details, par le filtre global). */
  @Get('pret')
  async pret(): Promise<{ statut: string }> {
    await this.sante.check([
      () => this.base.pingCheck('postgresql').withTimeout('2s'),
    ]);
    return { statut: 'pret' };
  }
}
