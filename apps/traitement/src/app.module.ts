import { resolve } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { lireConfiguration } from './config.js';
import { SanteModule } from './sante/sante.module.js';
import { TraitementModule } from './traitement/traitement.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // apps/traitement/.env, depuis src/ comme depuis dist/. Facultatif, absent de Docker.
      envFilePath: resolve(import.meta.dirname, '../.env'),
      validate: lireConfiguration,
    }),
    SanteModule,
    TraitementModule,
  ],
})
export class AppModule {}
