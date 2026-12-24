import { Controller, Get } from '@nestjs/common';
import { HealthCheckService } from '@nestjs/terminus';
import { EtatContenu } from '../contenu/etat-contenu.js';

@Controller('sante')
export class SanteController {
  constructor(
    private readonly sante: HealthCheckService,
    private readonly contenu: EtatContenu,
  ) {}

  /** 200 tant que le processus tourne, quel que soit l'état de ses dépendances. */
  @Get('vivant')
  vivant(): { statut: string } {
    return { statut: 'vivant' };
  }

  /** 200 si contenu est prêt, 503 sinon (Problem Details, par le filtre global). */
  @Get('pret')
  async pret(): Promise<{ statut: string }> {
    await this.sante.check([() => this.contenu.verifier()]);
    return { statut: 'pret' };
  }
}
