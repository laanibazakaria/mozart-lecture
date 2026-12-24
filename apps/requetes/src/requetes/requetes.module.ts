import { Module } from '@nestjs/common';
import { DepotRequetes } from './depot-requetes.js';
import { RequetesController } from './requetes.controller.js';
import { RequetesService } from './requetes.service.js';
import { StatutsConsommateur } from './statuts.consommateur.js';

@Module({
  controllers: [RequetesController, StatutsConsommateur],
  providers: [DepotRequetes, RequetesService],
  exports: [DepotRequetes],
})
export class RequetesModule {}
