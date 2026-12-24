import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { JournalJson } from '../commun/journal-json.js';
import { EtatContenu } from '../contenu/etat-contenu.js';
import { SanteController } from './sante.controller.js';

@Module({
  imports: [TerminusModule.forRoot({ logger: JournalJson })],
  controllers: [SanteController],
  providers: [EtatContenu],
})
export class SanteModule {}
