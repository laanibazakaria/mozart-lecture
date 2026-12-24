import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Probleme } from '../commun/probleme.js';
import { RoleExige, RolesGuard } from '../commun/roles.guard.js';
import { estUuid } from '../commun/uuid.js';
import type { LivrePublic, Page } from '../contrats/livre.js';
import { CreationLivreDto } from './creation-livre.dto.js';
import { CriteresLivresDto } from './criteres-livres.dto.js';
import { LivresService } from './livres.service.js';

@Controller('api/v1/livres')
@UseGuards(RolesGuard)
export class LivresController {
  constructor(private readonly livres: LivresService) {}

  @Get()
  lister(@Query() criteres: CriteresLivresDto): Promise<Page<LivrePublic>> {
    return this.livres.lister(criteres);
  }

  @Get(':id')
  async trouver(@Param('id') id: string): Promise<LivrePublic> {
    const livre = estUuid(id) ? await this.livres.trouver(id) : null;
    if (!livre) throw new Probleme(404, 'Aucun livre à cette adresse.');
    return livre;
  }

  @Post()
  @RoleExige('enseignant')
  creer(@Body() fiche: CreationLivreDto): Promise<LivrePublic> {
    return this.livres.creer(fiche);
  }
}
