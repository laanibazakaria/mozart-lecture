---
name: donnees-mozart
description: Accéder aux bases de MOZART - PostgreSQL et TypeORM, MongoDB et Mongoose, GridFS
---

# Données de MOZART

## Une base par service

| Service | Base | Contenu |
|---|---|---|
| auth | PostgreSQL `auth` | `utilisateurs`, `cles_jwt` |
| catalogue | PostgreSQL `catalogue` | `livres` |
| requetes | PostgreSQL `requetes` | `requetes`, `outbox` |
| contenu | MongoDB `contenu` | `chapitres`, `resultats`, GridFS `audios` |

Un service ne se connecte qu'à sa base, avec son propre utilisateur. Jamais de lecture
directe dans la base d'un autre service.

## PostgreSQL avec TypeORM 1

- `@nestjs/typeorm` 12 et `typeorm` 1.1, pilote `pg`. Connexion par les variables
  `PGHOST`, `PGPORT` (5432), `PGDATABASE`, `PGUSER`, `PGPASSWORD`.
- `synchronize: false`, toujours. Le schéma vient de migrations versionnées dans
  `src/migrations`, appliquées au démarrage (`migrationsRun: true`) en développement.
- Clés primaires `uuid` (`gen_random_uuid()`), dates `timestamptz` en UTC, noms de colonnes
  en `snake_case` (`cree_le`, `maj_le`), propriétés en `camelCase`.
- Énumérations du contrat en type `text` avec contrainte `CHECK`.
- Écritures liées (demande et outbox) dans une seule transaction
  (`dataSource.transaction(async (m) => { ... })`).
- Idempotence des demandes : index unique sur `(utilisateur_id, cle_idempotence)`.
- auth : mots de passe hachés avec argon2id (`argon2`), jamais en clair ni chiffrés.

## MongoDB avec Mongoose 9

- `@nestjs/mongoose` 12 et `mongoose` 9.13 ; connexion par `MONGO_URL`.
- `chapitres` : `{ livreId, numero, titre, texte, nbMots, importeLe }`, index unique
  `{ livreId: 1, numero: 1 }`. Réimporter un livre remplace ses chapitres.
- `resultats` : `{ requeteId, livreId, chapitre, type, texte?, mediaId?, creeLe }`, index
  unique sur `requeteId` : c'est ce qui rend les routes internes idempotentes.
- Audio : `GridFSBucket` du pilote `mongodb` (seau `audios`), fichiers WAV avec
  `metadata: { requeteId, livreId, chapitre }` et type `audio/wav`.

## Servir l'audio par plages

- `GET /api/v1/medias/{id}` : `Accept-Ranges: bytes`, `Content-Type: audio/wav`.
- Avec `Range: bytes=a-b` : 206, `Content-Range: bytes a-b/taille`, et
  `openDownloadStream(id, { start: a, end: b + 1 })`, car `end` exclut sa borne dans GridFS
  alors que HTTP l'inclut.
- Plage impossible : 416 avec `Content-Range: bytes */taille`.
- Transmettez le flux (`pipe`) : ne chargez jamais le fichier entier en mémoire.
