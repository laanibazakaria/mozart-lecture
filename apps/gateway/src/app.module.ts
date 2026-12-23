import { resolve } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { lireConfiguration } from './config.js';
import { RelaisModule } from './relais/relais.module.js';
import { SanteModule } from './sante/sante.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // apps/gateway/.env, depuis src/ comme depuis dist/. Facultatif.
      envFilePath: resolve(import.meta.dirname, '../.env'),
      validate: lireConfiguration,
    }),
    // /sante d'abord : le relais reçoit toutes les autres adresses.
    SanteModule,
    RelaisModule,
  ],
})
export class AppModule {}
