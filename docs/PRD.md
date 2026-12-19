# PRD : MOZART Lecture, version 1

Document de besoin produit, issu des parties 1 à 4 de l'atelier. Il dit quoi construire et
pourquoi ; les contrats de `docs/contrats/` disent comment les services se parlent.

## 1. Vision

Offrir aux étudiants une bibliothèque numérique de livres du domaine public, où l'on peut
lire un chapitre, en obtenir un résumé ou l'écouter. Les traitements longs (résumé, audio)
tournent en arrière-plan : l'interface reste rapide et le système accepte des pics de
demandes en ajoutant des instances de traitement.

## 2. Utilisateurs

- Visiteur : consulte le catalogue sans compte.
- Étudiant : lit, demande des résumés et des versions audio, suit ses demandes.
- Enseignant : comme un étudiant, et ajoute des livres au catalogue. Le premier compte
  enseignant est créé au démarrage à partir de `ENSEIGNANT_EMAIL` et
  `ENSEIGNANT_MOT_DE_PASSE`.

## 3. Périmètre

Dans le périmètre : comptes et connexion, catalogue, fiches, lecture, demandes de résumé et
d'audio, suivi des demandes, import de livres au format texte.

Hors périmètre de la version 1 : paiement, recommandations, annotations, lecture hors ligne,
formats EPUB ou PDF, récupération de mot de passe, comptes administrateur, déploiement en
production.

## 4. Exigences fonctionnelles

| Id | En tant que… | je veux… | Priorité |
|---|---|---|---|
| EF-01 | étudiant | créer un compte et me connecter | M |
| EF-02 | visiteur | chercher un livre par titre ou auteur, filtrer par langue | M |
| EF-03 | visiteur | consulter la fiche d'un livre et ses chapitres | M |
| EF-04 | étudiant | lire un chapitre | M |
| EF-05 | étudiant | demander le résumé ou l'audio d'un chapitre, puis suivre la demande | M |
| EF-06 | étudiant | lire le résumé et écouter l'audio, avec avance et retour | M |
| EF-07 | enseignant | créer la fiche d'un livre, puis importer son texte | M |
| EF-08 | étudiant | retrouver l'historique de mes demandes | S |

Priorités MoSCoW : M (indispensable), S (important), C (souhaitable), W (pas cette fois).

Règles de traitement :

- Résumé : extractif. On garde environ un tiers des phrases du chapitre (au moins une),
  celles dont les mots, hors mots vides, sont les plus fréquents dans le chapitre ; elles
  restent dans l'ordre du texte.
- Audio : synthèse vocale du texte du chapitre par espeak-ng, limitée à
  `AUDIO_MAX_CARACTERES` caractères, au format WAV.

Critères d'acceptation (extraits ; les autres sont dans la recette) :

- EF-01 : une adresse déjà utilisée donne 409 ; un mot de passe de moins de 8 caractères
  donne 400 ; la session dure une heure.
- EF-05 : étant donné un étudiant connecté sur la fiche d'un livre disponible, quand il
  demande le résumé du chapitre 2, alors la demande apparaît aussitôt « en attente », puis
  « en cours », puis « terminée », chaque changement visible en moins de 2 s ; un double
  clic ne crée qu'une demande.
- EF-07 : un livre reste « brouillon », invisible dans le catalogue, tant que son texte
  n'est pas importé ; il devient « disponible » quelques secondes après l'import.
- EF-08 : les demandes sont listées de la plus récente à la plus ancienne ; l'adresse
  de la demande d'un autre étudiant répond 404.

## 5. Exigences non fonctionnelles (ISO/IEC 25010:2023)

| Id | Caractéristique | Exigence vérifiable |
|---|---|---|
| ENF-01 | Efficacité de performance | 95 % des lectures du catalogue et des fiches en moins de 300 ms par la passerelle, sur un poste de développement ; une demande acceptée en moins de 200 ms |
| ENF-02 | Flexibilité (scalabilité) | traitement tourne avec 1 à 6 instances sans perte ni doublon de résultat ; `mozart.requetes.soumises` a 6 partitions |
| ENF-03 | Fiabilité (tolérance aux pannes) | traitement arrêté : les demandes attendent, puis sont traitées à son retour ; Kafka arrêté : les demandes sont acceptées, puis publiées à son retour |
| ENF-04 | Fiabilité (récupération) | un message reçu deux fois ne produit qu'un résultat ; une demande en échec dit pourquoi |
| ENF-05 | Sécurité (authenticité) | jetons RS256 vérifiés par la passerelle avec la clé publique (JWKS) ; mots de passe hachés avec argon2id ; aucun secret dans le code, les images ou Git |
| ENF-06 | Sécurité (confidentialité) | rôles étudiant et enseignant ; 404 pour la ressource d'un autre ; routes `/internal` fermées depuis l'extérieur ; seuls web et la passerelle sont publiés, sur 127.0.0.1 |
| ENF-07 | Maintenabilité (modularité) | un service, un projet npm, une base ; aucun accès à la base d'un autre service ; contrats versionnés |
| ENF-08 | Maintenabilité (testabilité, analysabilité) | lint, build et tests passent pour chaque application ; journaux JSON avec `x-request-id` de la passerelle aux consommateurs Kafka ; `/sante/vivant` et `/sante/pret` partout |
| ENF-09 | Capacité d'interaction | interface en français, utilisable au clavier, lisible de 360 à 1 440 px, contrastes du niveau AA des WCAG 2.2 |
| ENF-10 | Flexibilité (installabilité) | `docker compose --profile app up -d --build` lance tout sous Windows, macOS et Linux |

## 6. Architecture

Navigateur → web (Next.js, BFF) → passerelle → auth, catalogue, contenu, requetes.
requetes → Kafka (`mozart.requetes.soumises`) → traitement → contenu, puis Kafka
(`mozart.requetes.statuts`) → requetes. contenu → Kafka (`mozart.contenu.importe`) →
catalogue. Bases : PostgreSQL 18 (auth, catalogue, requetes), MongoDB 9.0 (contenu).
Détails : `docs/contrats/api.md` et `docs/contrats/evenements.md`.

## 7. Pile

Versions vérifiées le 8 décembre 2026 ; ne les changez pas sans accord de l'équipe.

| Élément | Version |
|---|---|
| Node.js | 26 LTS (24 LTS accepté, 24.15 au moins ; 22.9 au moins pour les scripts du kit) |
| Next.js, React | 16.5, 19.3 |
| Tailwind CSS | 4.3 |
| shadcn/ui (CLI) | 4.24, primitives Radix |
| NestJS | 12.6 (CLI 12, TypeScript 6) |
| TypeORM, pg | 1.1, 8.23 |
| Mongoose, pilote mongodb | 9.13, 7.9 |
| KafkaJS, par @nestjs/microservices | 2.2.4 |
| jose, argon2 | 6.3, 0.45 |
| http-proxy-middleware | 4.2 |
| PostgreSQL | 18, image `postgres:18-alpine` |
| MongoDB | 9.0, image `mongo:9.0` |
| Apache Kafka | 4.4.0 en mode KRaft, image `apache/kafka:4.4.0` |
| Synthèse vocale | espeak-ng, paquet Debian de l'image `node:26-trixie-slim` |

## 8. Jalons

| Jalon | Livrable | Vérification |
|---|---|---|
| F0 | projet Next.js, shadcn/ui, thème, mise en page | `npm run build` ; page d'accueil |
| F1 | couche d'accès à l'API, catalogue | recherche et pagination, contre la passerelle simulée |
| F2 | fiche du livre, lecteur de chapitre | navigation fiche → chapitre |
| F3 | connexion, inscription, cookie, `proxy.ts` | pages protégées redirigées |
| F4 | demandes, suivi, résumé, lecteur audio | une demande avance jusqu'à « terminée » |
| F5 | espace enseignant : fiche et import | un livre importé devient disponible |
| F6 | états, accessibilité, responsive | revue au clavier et à 360 px |
| B0 | infrastructure Compose | `docker compose ps` : tout « healthy » |
| B1 | auth : comptes, jetons, JWKS | inscription, connexion, `/.well-known/jwks.json` |
| B2 | passerelle : routes, jetons, en-têtes, débit | 401, 403 et 404 sur `/internal` |
| B3 | catalogue et consommateur `contenu.importe` | création, recherche |
| B4 | contenu : import, chapitres, résultats, audio | import, lecture, plage d'octets 206 |
| B5 | requetes : demandes, idempotence, outbox | 202, même clé → même demande |
| B6 | traitement : résumé et audio | une demande devient « terminée » |
| B7 | Dockerfiles, profil `app`, web en mode http | tout MOZART dans Docker |
| B8 | recette, mise à l'échelle, pannes | recette verte, expériences de la partie 7 |

## 9. Critères de réussite

- `node scripts/recette.mjs` satisfait tous ses critères.
- Les expériences de la partie 7 se comportent comme prévu : trois instances de traitement
  se partagent les partitions ; une panne de traitement ou de Kafka ne perd aucune demande.

## 10. Risques et hypothèses

- Le code est écrit avec un agent : chaque jalon est relu, vérifié et commité par l'équipe.
- KafkaJS n'est plus maintenu ; il reste le client du transport Kafka de NestJS. Un
  changement de client ferait l'objet d'un ADR.
- La synthèse vocale d'espeak-ng est robotique ; un vrai moteur de synthèse viendrait plus
  tard, derrière la même interface.
- Un seul broker Kafka et des bases sans réplique : adapté au développement, pas à la
  production (chapitres 4 et 5 du cours).
