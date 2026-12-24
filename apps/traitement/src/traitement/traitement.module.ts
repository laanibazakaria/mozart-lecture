import { Module } from '@nestjs/common';
import {
  REGLAGES_PAR_DEFAUT,
  REGLAGES_SYNTHESE,
  Synthese,
} from '../audio/synthese.js';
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
    // Remplacés dans les tests, pour ne pas attendre vraiment ni lancer espeak-ng.
    { provide: ATTENDRE, useValue: attendre },
    { provide: DELAIS_CONTENU, useValue: DELAIS_PAR_DEFAUT },
    { provide: REGLAGES_SYNTHESE, useValue: REGLAGES_PAR_DEFAUT },
  ],
  exports: [TraitementService],
})
export class TraitementModule {}
