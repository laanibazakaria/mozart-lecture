import { Controller, Get, Param } from '@nestjs/common';
import type { ChapitreTexte } from '../contrats/contenu.js';
import { ChapitresService } from './chapitres.service.js';

/**
 * Lecture du texte par traitement, sur le réseau Docker seulement : la passerelle ne relaie
 * jamais /internal. Aucune identité n'est donc exigée.
 */
@Controller('internal/livres')
export class ChapitresInterneController {
  constructor(private readonly chapitres: ChapitresService) {}

  @Get(':id/chapitres/:numero')
  lire(
    @Param('id') id: string,
    @Param('numero') numero: string,
  ): Promise<ChapitreTexte> {
    return this.chapitres.lire(id.toLowerCase(), numero);
  }
}
