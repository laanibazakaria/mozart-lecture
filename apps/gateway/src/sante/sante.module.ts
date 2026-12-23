import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { JournalJson } from '../commun/journal-json.js';
import { IndicateurJwks } from './indicateur-jwks.js';
import { SanteController } from './sante.controller.js';

@Module({
  imports: [TerminusModule.forRoot({ logger: JournalJson })],
  controllers: [SanteController],
  providers: [IndicateurJwks],
})
export class SanteModule {}
