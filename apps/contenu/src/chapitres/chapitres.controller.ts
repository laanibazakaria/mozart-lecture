import {
  Controller,
  Get,
  HttpCode,
  Param,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Probleme } from '../commun/probleme.js';
import { GardeRoles, Roles } from '../commun/roles.js';
import { UUID, Utilisateur } from '../commun/utilisateur.decorator.js';
import type { Chapitre, ChapitreTexte, Import } from '../contrats/contenu.js';
import { ChapitresService } from './chapitres.service.js';

@Controller('api/v1/livres')
export class ChapitresController {
  constructor(private readonly chapitres: ChapitresService) {}

  /**
   * Réservé aux enseignants ; la garde passe avant la lecture du fichier. La taille
   * maximale vient de MulterModule (ChapitresModule) : au-delà, 413.
   */
  @Put(':id/contenu')
  @HttpCode(202)
  @Roles('enseignant')
  @UseGuards(GardeRoles)
  @UseInterceptors(FileInterceptor('fichier'))
  importer(
    @Param('id') id: string,
    @UploadedFile() fichier: Express.Multer.File | undefined,
  ): Promise<Import> {
    if (!UUID.test(id)) {
      throw new Probleme(400, 'Identifiant de livre invalide : UUID attendu.');
    }
    return this.chapitres.importer(id.toLowerCase(), fichier?.buffer);
  }

  /** Public, sans erreur : un livre inconnu ou pas encore importé donne []. */
  @Get(':id/chapitres')
  lister(@Param('id') id: string): Promise<Chapitre[]> {
    return this.chapitres.lister(id.toLowerCase());
  }

  @Get(':id/chapitres/:numero')
  lire(
    @Utilisateur() _utilisateur: string,
    @Param('id') id: string,
    @Param('numero') numero: string,
  ): Promise<ChapitreTexte> {
    return this.chapitres.lire(id.toLowerCase(), numero);
  }
}
