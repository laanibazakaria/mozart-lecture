import { resolve } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ChapitresModule } from './chapitres/chapitres.module.js';
import { lireConfiguration, type Configuration } from './config.js';
import { ResultatsModule } from './resultats/resultats.module.js';
import { SanteModule } from './sante/sante.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // apps/contenu/.env, depuis src/ comme depuis dist/. Absent dans Docker : sans effet.
      envFilePath: resolve(import.meta.dirname, '../.env'),
      validate: lireConfiguration,
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Configuration, true>) => ({
        uri: config.get('MONGO_URL', { infer: true }),
        serverSelectionTimeoutMS: 5000,
        // Au démarrage, quelques essais, puis arrêt : Docker relance le service.
        retryAttempts: 5,
        retryDelay: 2000,
      }),
    }),
    SanteModule,
    ChapitresModule,
    ResultatsModule,
  ],
})
export class AppModule {}
