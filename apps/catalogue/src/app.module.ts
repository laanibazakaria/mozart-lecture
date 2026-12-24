import { resolve } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { optionsBase } from './base-de-donnees.js';
import { lireConfiguration, type Configuration } from './config.js';
import { LivresModule } from './livres/livres.module.js';
import { SanteModule } from './sante/sante.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // apps/catalogue/.env, depuis src/ comme depuis dist/. Absent dans Docker : sans effet.
      envFilePath: resolve(import.meta.dirname, '../.env'),
      validate: lireConfiguration,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Configuration, true>) =>
        optionsBase({
          PGHOST: config.get('PGHOST', { infer: true }),
          PGPORT: config.get('PGPORT', { infer: true }),
          PGDATABASE: config.get('PGDATABASE', { infer: true }),
          PGUSER: config.get('PGUSER', { infer: true }),
          PGPASSWORD: config.get('PGPASSWORD', { infer: true }),
        }),
    }),
    SanteModule,
    LivresModule,
  ],
})
export class AppModule {}
