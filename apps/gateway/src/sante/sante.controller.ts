import { Controller, Get } from '@nestjs/common';
import { HealthCheckService } from '@nestjs/terminus';
import { IndicateurJwks } from './indicateur-jwks.js';

@Controller('sante')
export class SanteController {
  constructor(
    private readonly sante: HealthCheckService,
    private readonly jwks: IndicateurJwks,
  ) {}

  /** 200 tant que le processus tourne, quel que soit l'état des services. */
  @Get('vivant')
  vivant(): { statut: string } {
    return { statut: 'vivant' };
  }

  /**
   * 200 si le JWKS d'auth est lisible, 503 sinon (Problem Details, par le filtre global).
   * Les autres services ne comptent pas : la panne d'un seul ne ferme pas la passerelle.
   */
  @Get('pret')
  async pret(): Promise<{ statut: string }> {
    await this.sante.check([() => this.jwks.verifier('jwks')]);
    return { statut: 'pret' };
  }
}
