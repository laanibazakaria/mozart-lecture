import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { MulterModule } from '@nestjs/platform-express';
import type { Configuration } from '../config.js';
import { EvenementsModule } from '../evenements/evenements.module.js';
import { ChapitreDocument, SchemaChapitre } from './chapitre.schema.js';
import { ChapitresInterneController } from './chapitres-interne.controller.js';
import { ChapitresController } from './chapitres.controller.js';
import { ChapitresService } from './chapitres.service.js';
import { DepotChapitres } from './depot-chapitres.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ChapitreDocument.name, schema: SchemaChapitre },
    ]),
    // Fichier gardé en mémoire : multer s'arrête dès que la limite est dépassée (413).
    MulterModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Configuration, true>) => ({
        limits: {
          fileSize: config.get('TAILLE_MAX_FICHIER', { infer: true }),
          files: 1,
          fields: 10,
          parts: 11,
        },
      }),
    }),
    EvenementsModule,
  ],
  controllers: [ChapitresController, ChapitresInterneController],
  providers: [ChapitresService, DepotChapitres],
})
export class ChapitresModule {}
