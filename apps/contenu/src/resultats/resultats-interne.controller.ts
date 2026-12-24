import {
  Body,
  Controller,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import type { ResultatEnregistre } from '../contrats/contenu.js';
import { AudioDto, ResumeDto } from './resultats.dto.js';
import { ResultatsService, type Enregistrement } from './resultats.service.js';

/**
 * Enregistrement des résultats par traitement, sur le réseau Docker seulement : la
 * passerelle ne relaie jamais /internal. 201 pour un nouveau résultat ; 200, avec le même
 * corps, si la demande en avait déjà un.
 */
@Controller('internal/resultats')
export class ResultatsInterneController {
  constructor(private readonly resultats: ResultatsService) {}

  @Post()
  async resume(
    @Body() corps: ResumeDto,
    @Res({ passthrough: true }) reponse: Response,
  ): Promise<ResultatEnregistre> {
    return repondre(await this.resultats.enregistrerResume(corps), reponse);
  }

  /** La taille maximale vient de MulterModule (ResultatsModule) : au-delà, 413. */
  @Post('audio')
  @UseInterceptors(FileInterceptor('fichier'))
  async audio(
    @Body() champs: AudioDto,
    @UploadedFile() fichier: Express.Multer.File | undefined,
    @Res({ passthrough: true }) reponse: Response,
  ): Promise<ResultatEnregistre> {
    return repondre(
      await this.resultats.enregistrerAudio(champs, fichier?.buffer),
      reponse,
    );
  }
}

function repondre(
  { cree, resultat }: Enregistrement,
  reponse: Response,
): ResultatEnregistre {
  reponse.status(cree ? 201 : 200);
  return resultat;
}
