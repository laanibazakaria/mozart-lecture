#!/bin/bash
# Une base et un rôle par service : chaque service ne voit que ses propres données.
# PostgreSQL n'exécute ce script qu'au premier démarrage, quand le volume est vide.
set -e

creer_base() {
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres \
       -v nom="$1" -v mdp="$2" <<'SQL'
CREATE ROLE :"nom" LOGIN PASSWORD :'mdp';
CREATE DATABASE :"nom" OWNER :"nom";
REVOKE ALL ON DATABASE :"nom" FROM PUBLIC;
SQL
}

creer_base auth "$AUTH_DB_PASSWORD"
creer_base catalogue "$CATALOGUE_DB_PASSWORD"
creer_base requetes "$REQUETES_DB_PASSWORD"
