import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { REGLAGES_SYNTHESE, reglagesDe, Synthese } from '../audio/synthese.js';
import {
  ClientContenu,
  DELAIS_CONTENU,
  DELAIS_PAR_DEFAUT,
} from '../contenu/client-contenu.js';
import { attendre } from './reprises.js';
import { ATTENDRE, TraitementService } from './traitement.service.js';

@Module({
  providers: [
    TraitementService,
    ClientContenu,
    Synthese,
    // Remplacés dans les tests, pour ne pas attendre vraiment ni lancer le vrai programme.
    { provide: ATTENDRE, useValue: attendre },
    { provide: DELAIS_CONTENU, useValue: DELAIS_PAR_DEFAUT },
    {
      provide: REGLAGES_SYNTHESE,
      useFactory: reglagesDe,
      inject: [ConfigService],
    },
  ],
  exports: [TraitementService],
})
export class TraitementModule {}
