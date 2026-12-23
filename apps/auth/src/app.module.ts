import { resolve } from 'node:path';
import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { lireConfiguration, type Configuration } from './config.js';
import { SanteModule } from './sante/sante.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // apps/auth/.env, depuis src/ comme depuis dist/. Absent dans Docker : sans effet.
      envFilePath: resolve(import.meta.dirname, '../.env'),
      validate: lireConfiguration,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Configuration, true>) => ({
        type: 'postgres' as const,
        host: config.get('PGHOST', { infer: true }),
        port: config.get('PGPORT', { infer: true }),
        database: config.get('PGDATABASE', { infer: true }),
        username: config.get('PGUSER', { infer: true }),
        password: config.get('PGPASSWORD', { infer: true }),
        synchronize: false,
        // Le journal SQL de TypeORM écrit les paramètres (adresses, empreintes) : coupé.
        logging: false,
        connectTimeoutMS: 3000,
        // Une connexion inactive perdue (PostgreSQL arrêté) ne doit pas arrêter le service.
        poolErrorHandler: (erreur: unknown) =>
          new Logger('PostgreSQL').warn(
            `Connexion perdue : ${erreur instanceof Error ? erreur.message : 'cause inconnue'}`,
          ),
      }),
    }),
    SanteModule,
  ],
})
export class AppModule {}
