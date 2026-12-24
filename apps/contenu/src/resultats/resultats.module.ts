import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { MulterModule } from '@nestjs/platform-express';
import type { Configuration } from '../config.js';
import { DepotResultats } from './depot-resultats.js';
import { MediasController } from './medias.controller.js';
import { ResultatDocument, SchemaResultat } from './resultat.schema.js';
import { ResultatsInterneController } from './resultats-interne.controller.js';
import { ResultatsController } from './resultats.controller.js';
import { ResultatsService } from './resultats.service.js';
import { StockageAudio } from './stockage-audio.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ResultatDocument.name, schema: SchemaResultat },
    ]),
    // Audio gardé en mémoire le temps de le copier dans GridFS ; au-delà de la limite, 413.
    MulterModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Configuration, true>) => ({
        limits: {
          fileSize: config.get('TAILLE_MAX_AUDIO', { infer: true }),
          files: 1,
          fields: 10,
          parts: 11,
        },
      }),
    }),
  ],
  controllers: [
    ResultatsController,
    MediasController,
    ResultatsInterneController,
  ],
  providers: [ResultatsService, DepotResultats, StockageAudio],
})
export class ResultatsModule {}
