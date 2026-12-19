# MOZART Lecture : instructions pour les agents de code

MOZART Lecture est une bibliothèque numérique en microservices, construite dans l'atelier du
cours de systèmes distribués. Les étudiants y lisent des livres du domaine public, et
demandent le résumé ou la version audio d'un chapitre, produits en arrière-plan.

## Lire avant d'écrire du code

1. `docs/PRD.md` : le besoin, les exigences (EF, ENF), la pile et les jalons.
2. `docs/contrats/api.md` et `docs/contrats/evenements.md` : les contrats. Ils priment sur
   tout le reste. S'il faut en changer un, proposez la modification avant de coder.
3. Le skill du domaine concerné, dans `.agents/skills/`. `.claude/skills/` en est une copie
   pour Claude Code : une modification se fait dans les deux dossiers.

## Organisation du dépôt

| Dossier | Rôle | Pile |
|---|---|---|
| apps/web | interface web et BFF, port 3000 | Next.js 16, Tailwind CSS 4, shadcn/ui |
| apps/gateway | passerelle d'API, port 8080 | NestJS 12 |
| apps/auth | comptes et jetons, port 3101 | NestJS 12, PostgreSQL (base auth) |
| apps/catalogue | fiches des livres, port 3102 | NestJS 12, PostgreSQL, Kafka |
| apps/contenu | textes, résultats, audio, port 3103 | NestJS 12, MongoDB et GridFS, Kafka |
| apps/requetes | demandes des utilisateurs, port 3104 | NestJS 12, PostgreSQL, Kafka |
| apps/traitement | résumés et audio, port 3105 (santé) | NestJS 12, Kafka, espeak-ng |
| compose.yaml, infra/ | bases, Kafka, lancement | Docker Compose |
| scripts/ | passerelle simulée et recette de bout en bout | Node.js 26, sans dépendance |

Chaque application est un projet npm indépendant : son `package.json`, son
`package-lock.json`, son `Dockerfile`. Les services ne partagent aucun code, seulement les
contrats.

## Commandes

- Passerelle simulée, pour l'interface avant les services :
  `node --env-file-if-exists=.env scripts/passerelle-simulee.mjs` (port 8080, comme la vraie
  passerelle : une seule des deux à la fois).
- Infrastructure : `docker compose up -d`, puis `docker compose ps`.
- Un service en développement : `cd apps/<service> && npm run start:dev`.
- L'interface : `cd apps/web && npm run dev`, puis http://localhost:3000.
- Tout MOZART dans Docker : `docker compose --profile app up -d --build`.
- Recette de bout en bout : `node --env-file-if-exists=.env scripts/recette.mjs`.

## Règles

- Versions : celles de la section « Pile » de `docs/PRD.md`. N'en changez aucune sans le
  demander. Avant d'employer une bibliothèque, lisez sa documentation à jour : serveur MCP
  Context7, ou `node_modules/next/dist/docs/` pour Next.js. Vos connaissances peuvent
  dater d'une version antérieure.
- Secrets : jamais dans le code, les images ou Git. Ils viennent de l'environnement
  (`.env` en local, jamais versionné). Ne lisez pas `.env` et n'affichez aucun secret.
- Données : un service n'accède qu'à sa propre base. Pour les données d'un autre service,
  il passe par son API ou par ses événements.
- HTTP : routes publiques sous `/api/v1`, erreurs au format Problem Details (RFC 9457),
  `x-request-id` propagé dans les journaux, les appels HTTP et les en-têtes Kafka.
- Langue : code et commentaires en français, identifiants sans accents (`livre`,
  `chapitre`, `requete`) ; textes de l'interface en français correct, avec accents.
- Petites étapes : un jalon à la fois, un commit par étape qui fonctionne. Signalez toute
  modification d'un autre service que celui du jalon.
- Ne contournez jamais une vérification qui échoue (test désactivé, `any`, `@ts-ignore`,
  `--force`, `--no-verify`) : expliquez le problème et proposez une correction.

## Définition de « terminé »

Une tâche est terminée quand le code compile, que le lint et les tests passent, que le
service démarre et répond 200 sur `/sante/pret`, que le comportement attendu par le jalon a
été vérifié par une commande dont vous montrez le résultat, et que le contrat est respecté.
