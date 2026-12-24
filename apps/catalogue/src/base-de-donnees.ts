import { Logger } from '@nestjs/common';
import type { DataSourceOptions } from 'typeorm';
import type { Configuration } from './config.js';
import { Livre } from './livres/livre.entity.js';
import { CreerLivres1798110000000 } from './migrations/1798110000000-creer-livres.js';

type Connexion = Pick<
  Configuration,
  'PGHOST' | 'PGPORT' | 'PGDATABASE' | 'PGUSER' | 'PGPASSWORD'
>;

/** Connexion à la base « catalogue », la seule que ce service lit et écrit. */
export function optionsBase(connexion: Connexion) {
  return {
    type: 'postgres',
    host: connexion.PGHOST,
    port: connexion.PGPORT,
    database: connexion.PGDATABASE,
    username: connexion.PGUSER,
    password: connexion.PGPASSWORD,
    entities: [Livre],
    // Le schéma ne vient que des migrations. TypeORM note dans la table « migrations »
    // celles qu'il a appliquées : un redémarrage ne les rejoue pas.
    synchronize: false,
    migrationsRun: true,
    migrations: [CreerLivres1798110000000],
    // gen_random_uuid() est intégrée à PostgreSQL ; toute autre extension vient d'une
    // migration, jamais de TypeORM.
    uuidExtension: 'pgcrypto',
    installExtensions: false,
    // Le journal SQL de TypeORM écrit les paramètres des requêtes : coupé.
    logging: false,
    connectTimeoutMS: 3000,
    // Une connexion inactive perdue (PostgreSQL arrêté) ne doit pas arrêter le service.
    poolErrorHandler: (erreur: unknown) =>
      new Logger('PostgreSQL').warn(
        `Connexion perdue : ${erreur instanceof Error ? erreur.message : 'cause inconnue'}`,
      ),
  } satisfies DataSourceOptions;
}
