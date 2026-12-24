import { Controller, Get, Param } from '@nestjs/common';
import { Utilisateur } from '../commun/utilisateur.decorator.js';
import type { Resultat } from '../contrats/contenu.js';
import { ResultatsService } from './resultats.service.js';

/** Résultats non personnels : tout utilisateur connecté qui connaît l'identifiant les lit. */
@Controller('api/v1/resultats')
export class ResultatsController {
  constructor(private readonly resultats: ResultatsService) {}

  @Get(':id')
  lire(
    @Utilisateur() _utilisateur: string,
    @Param('id') id: string,
  ): Promise<Resultat> {
    return this.resultats.lire(id);
  }
}
