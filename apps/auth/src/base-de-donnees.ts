import { Logger } from '@nestjs/common';
import type { DataSourceOptions } from 'typeorm';
import { ClientBorne } from './commun/client-borne.js';
import { messageDe } from './commun/message-erreur.js';
import type { Configuration } from './config.js';
import { CleJwt } from './jetons/cle-jwt.entity.js';
import { CreerUtilisateurs1798041600000 } from './migrations/1798041600000-creer-utilisateurs.js';
import { CreerClesJwt1798041660000 } from './migrations/1798041660000-creer-cles-jwt.js';
import { Utilisateur } from './utilisateurs/utilisateur.entity.js';

type Connexion = Pick<
  Configuration,
  'PGHOST' | 'PGPORT' | 'PGDATABASE' | 'PGUSER' | 'PGPASSWORD'
>;

/** Connexion à la base « auth », la seule que ce service lit et écrit. */
export function optionsBase(connexion: Connexion) {
  return {
    type: 'postgres',
    host: connexion.PGHOST,
    port: connexion.PGPORT,
    database: connexion.PGDATABASE,
    username: connexion.PGUSER,
    password: connexion.PGPASSWORD,
    entities: [Utilisateur, CleJwt],
    // Le schéma ne vient que des migrations. TypeORM note dans la table « migrations »
    // celles qu'il a appliquées : un redémarrage ne les rejoue pas.
    synchronize: false,
    migrationsRun: true,
    migrations: [CreerUtilisateurs1798041600000, CreerClesJwt1798041660000],
    // gen_random_uuid() est intégrée à PostgreSQL : aucune extension à installer.
    uuidExtension: 'pgcrypto',
    installExtensions: false,
    // Le journal SQL de TypeORM écrit les paramètres (adresses, empreintes) : coupé.
    logging: false,
    connectTimeoutMS: 3000,
    // PostgreSQL annule une requête trop longue ; s'il est figé, le pilote l'abandonne. Sans
    // cela, des requêtes bloquées finiraient par occuper toutes les connexions. Vaut aussi
    // pour les migrations.
    extra: {
      statement_timeout: 4000,
      query_timeout: 4500,
      // Ferme la connexion abandonnée, au lieu de la rendre à la réserve.
      Client: ClientBorne,
    },
    // Une connexion inactive perdue (PostgreSQL arrêté) ne doit pas arrêter le service.
    poolErrorHandler: (erreur: unknown) =>
      new Logger('PostgreSQL').warn(`Connexion perdue : ${messageDe(erreur)}`),
  } satisfies DataSourceOptions;
}
