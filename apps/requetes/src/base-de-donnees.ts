import { Logger } from '@nestjs/common';
import type { DataSourceOptions } from 'typeorm';
import { messageDe } from './commun/message-erreur.js';
import type { Configuration } from './config.js';
import { CreerRequetes1798130000000 } from './migrations/1798130000000-creer-requetes.js';
import { MessageOutbox } from './requetes/message-outbox.entity.js';
import { Requete } from './requetes/requete.entity.js';

type Connexion = Pick<
  Configuration,
  'PGHOST' | 'PGPORT' | 'PGDATABASE' | 'PGUSER' | 'PGPASSWORD'
>;

/** Connexion à la base « requetes », la seule que ce service lit et écrit. */
export function optionsBase(connexion: Connexion) {
  return {
    type: 'postgres',
    host: connexion.PGHOST,
    port: connexion.PGPORT,
    database: connexion.PGDATABASE,
    username: connexion.PGUSER,
    password: connexion.PGPASSWORD,
    entities: [Requete, MessageOutbox],
    // Le schéma ne vient que des migrations. TypeORM note dans la table « migrations »
    // celles qu'il a appliquées : un redémarrage ne les rejoue pas.
    synchronize: false,
    migrationsRun: true,
    migrations: [CreerRequetes1798130000000],
    // gen_random_uuid() est intégrée à PostgreSQL ; toute autre extension vient d'une
    // migration, jamais de TypeORM.
    uuidExtension: 'pgcrypto',
    installExtensions: false,
    // Le journal SQL de TypeORM écrit les paramètres des requêtes : coupé.
    logging: false,
    connectTimeoutMS: 3000,
    // PostgreSQL annule une requête trop longue ; s'il est figé, le pilote l'abandonne. Sans
    // cela, des requêtes bloquées finiraient par occuper toutes les connexions. Plus court
    // que le délai du consommateur Kafka (5 s). Vaut aussi pour les migrations.
    extra: {
      statement_timeout: 4000,
      query_timeout: 4500,
      // Le relais garde sa transaction ouverte pendant les envois à Kafka (5 s par message
      // au plus) : au-delà, PostgreSQL la ferme et libère les lignes de l'outbox.
      idle_in_transaction_session_timeout: 15000,
    },
    // Une connexion inactive perdue (PostgreSQL arrêté) ne doit pas arrêter le service.
    poolErrorHandler: (erreur: unknown) =>
      new Logger('PostgreSQL').warn(`Connexion perdue : ${messageDe(erreur)}`),
  } satisfies DataSourceOptions;
}
