---
name: nestjs-service-mozart
description: Écrire un service NestJS de MOZART (tout apps/ sauf web) - structure, erreurs, tests, image
---

# Service NestJS de MOZART

## Créer le projet

- Depuis le dossier `apps/` :
  `npx @nestjs/cli@12 new <service> --type esm --package-manager npm --skip-git`
- NestJS 12 : paquets ESM seulement, Node.js 26 LTS, TypeScript 6 (ne passez pas à
  TypeScript 7), tests avec Vitest, lint avec oxlint.
- ESM : imports relatifs avec l'extension `.js` (`./livres.service.js`) ; pas de
  `__dirname`, mais `import.meta.dirname`.

## Structure

```text
src/
  main.ts          démarrage : validation, filtre d'erreurs, journal JSON, port
  app.module.ts
  config.ts        variables d'environnement lues et validées au démarrage
  sante/           GET /sante/vivant et GET /sante/pret (@nestjs/terminus)
  <domaine>/       module, contrôleur, service, entités ou schémas, DTO
  contrats/        types des corps et des événements, recopiés de docs/contrats
```

## Règles

- Chemins : pas de préfixe global ; chaque contrôleur donne son chemin complet
  (`@Controller('api/v1/livres')`, `@Controller('sante')`, `@Controller('internal')`).
- Configuration : `@nestjs/config` ; le service refuse de démarrer, avec un message clair,
  si une variable obligatoire manque. Valeurs par défaut pour le développement local :
  `localhost` et les ports du tableau d'AGENTS.md. En développement, le service lit
  `apps/<service>/.env`, que l'équipe crée à partir de `apps/<service>/.env.exemple` :
  écrivez le modèle, sans aucune valeur secrète, jamais le `.env` lui-même.
- Validation : `ValidationPipe` global (`whitelist`, `forbidNonWhitelisted`, `transform`)
  et DTO avec class-validator ; un corps invalide donne 400.
- Erreurs : un filtre global renvoie `application/problem+json`
  (`type`, `title`, `status`, `detail`, `instance`), sans pile d'appels ni message interne.
- Identité : la passerelle a vérifié le jeton et transmet `x-utilisateur-id` et
  `x-utilisateur-role`. Lisez-les par un décorateur `@Utilisateur()` ; un garde
  `@Roles('enseignant')` protège les routes réservées. La ressource d'un autre utilisateur
  donne 404, jamais 403.
- Journaux : `new ConsoleLogger({ json: true })` ; chaque ligne porte le `x-request-id`
  (middleware et AsyncLocalStorage). Ne journalisez ni mot de passe ni jeton.
- Appels HTTP sortants : `fetch` natif avec `AbortSignal.timeout(3000)` et l'en-tête
  `x-request-id`.
- Santé : `/sante/vivant` répond 200 tant que le processus tourne ; `/sante/pret` répond
  200 si les dépendances (base, Kafka, service appelé) répondent, 503 sinon.
- Arrêt propre : `app.enableShutdownHooks()` ; fermez consommateurs et connexions.

## Tests

- Vitest pour la logique pure : découpage des chapitres, transitions de statut, résumé.
- Au moins un test de bout en bout du contrôleur principal (`supertest`).
- `npm run lint`, `npm run build` et `npm test` passent avant chaque commit.

## Dockerfile

```dockerfile
FROM node:26-trixie-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:26-trixie-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
CMD ["node", "dist/main.js"]
```

- Vérifiez que `nest build` produit bien `dist/main.js` ; sinon, corrigez le chemin.
- `.dockerignore` : `node_modules`, `dist`, `coverage`, `.env`.
- Service traitement : ajoutez la synthèse vocale à l'image finale, avant `USER node` :

  ```dockerfile
  RUN apt-get update && apt-get install -y --no-install-recommends espeak-ng \
      && rm -rf /var/lib/apt/lists/*
  ```
