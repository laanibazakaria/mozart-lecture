# Prompts des jalons de MOZART Lecture

Repris tels quels du document de l'atelier. Pour chaque jalon : une session neuve,
le prompt de démarrage (`docs/META_PROMPT.md`), sa réponse, puis le prompt du jalon.
Le jalon B0 (infrastructure) et la recette B8 se font sans agent.

## F0 · Le projet et le thème

Jalon F0 : créer le projet de l'interface web et son thème. Applique le skill nextjs-frontend-mozart, section « Créer le projet ».

- Crée `apps/web` avec create-next-app 16 et shadcn/ui, primitives Radix, avec les commandes du skill.
- Règle `next.config.ts` : `cacheComponents` désactivé, taille des Server Actions portée à 3 Mo.
- Pose le thème de MOZART dans `app/globals.css`, en clair et en sombre, comme le décrit le skill.
- Crée la mise en page commune : un en-tête avec le nom « MOZART Lecture » et les liens « Catalogue » et « Connexion », un pied de page, une police lisible.
- La page d'accueil affiche pour l'instant le titre « Catalogue » et un texte d'attente.

Vérification : `npm run lint` et `npm run build` réussissent, puis la page s'affiche sur http://localhost:3000. Commence par ton plan et attends mon accord.

## F1 · L'accès à l'API et le catalogue

Jalon F1 : la couche d'accès à l'API et la page du catalogue. La passerelle simulée tourne sur http://localhost:8080 : c'est notre seule source de données, et tu ne la modifies pas.

- `lib/api/types.ts` : les types des ressources de `docs/contrats/api.md`.
- `lib/api/client.ts` : les fonctions d'accès, comme le décrit le skill (`GATEWAY_URL`, délai, `x-request-id`, erreurs Problem Details).
- La page `/` : recherche par titre ou auteur, filtre de langue, pagination de 12 livres par page, état vide et état d'erreur. Les paramètres de recherche sont dans l'URL, pour que la page se partage et se recharge.
- Une carte par livre : titre, auteur, année, langue, nombre de chapitres, lien vers `/livres/{id}`.

Vérification : lint et build ; montre-moi une recherche qui trouve « phare », une recherche qui ne trouve rien, et le filtre de langue « en ».

## F2 · La fiche et le lecteur

Jalon F2 : la fiche d'un livre et la lecture d'un chapitre.

- `/livres/[id]` : la fiche (titre, auteur, année, langue, résumé, nombre de mots) et la liste des chapitres, chacun avec un lien vers sa lecture. Un livre inconnu affiche la page « introuvable ».
- `/livres/[id]/lire/[numero]` : le titre et le texte du chapitre, mis en page pour la lecture (lignes d'environ 70 caractères, paragraphes aérés), avec des liens vers le chapitre précédent et le suivant.
- La lecture exige d'être connecté. La connexion viendra au jalon F3 : pour l'instant, transmets le jeton du cookie `mozart_session` s'il existe, et affiche un message clair, avec un lien vers la connexion, quand la passerelle répond 401.

Vérification : lint et build ; la fiche d'un livre de démonstration, un identifiant de livre inventé, et le message affiché pour un chapitre sans connexion.

## F3 · L'authentification

Jalon F3 : inscription, connexion, déconnexion et protection des pages.

- `/inscription` et `/connexion` : formulaires avec Server Actions et `useActionState`, et des messages clairs pour chaque erreur du contrat (409, 400, 401). Un échec de connexion ne dit jamais lequel des deux identifiants est faux.
- À la connexion, pose le cookie `mozart_session` comme le décrit le skill, puis renvoie vers la page demandée (paramètre `suivant`) ou vers l'accueil. La déconnexion supprime le cookie.
- `proxy.ts` renvoie vers `/connexion` les pages protégées quand le cookie manque : `/livres/*/lire/*`, `/demandes` et `/enseignant/*`.
- L'en-tête affiche le nom de l'utilisateur, lu par `/api/v1/auth/moi`, et un menu : « Mes demandes », « Espace enseignant » pour un enseignant, « Se déconnecter ».

Vérification : lint et build ; crée un compte, connecte-toi, lis un chapitre, déconnecte-toi. Le compte enseignant de démonstration s'affiche au démarrage de la passerelle simulée.

## F4 · Les demandes et l'audio

Jalon F4 : demander un résumé ou un audio, suivre ses demandes, lire et écouter le résultat.

- Sur la page de lecture, deux boutons : « Résumer ce chapitre » et « Écouter ce chapitre ». Chacun envoie une Server Action qui appelle `POST /api/v1/requetes`, avec une `Idempotency-Key` générée à l'affichage du formulaire, puis mène à `/demandes`.
- `/demandes` : mes demandes, de la plus récente à la plus ancienne, avec le titre du livre, le chapitre, le type et un badge de statut. La page se rafraîchit toutes les 2 s tant qu'une demande est en attente ou en cours, et annonce les changements avec `aria-live`.
- Une demande terminée affiche le résumé, lu par `GET /api/v1/resultats/{id}`, ou un lecteur `<audio controls>` qui lit `/medias/{mediaId}`. Une demande en échec affiche son message.
- `app/medias/[id]/route.ts` relaie l'audio vers la passerelle, avec l'en-tête `Range` et le jeton, comme le décrit le skill.

Vérification : lint et build ; une demande de résumé et une demande d'audio jusqu'à « terminée » ; un double clic rapide ne crée qu'une demande.

## F5 · L'espace enseignant

Jalon F5 : l'espace enseignant.

- `/enseignant/livres` : un formulaire crée la fiche d'un livre (titre, auteur, année, langue, résumé), puis mène à `/enseignant/livres/{id}`. Un étudiant qui ouvre la page voit un message d'accès refusé, car la passerelle répond 403.
- `/enseignant/livres/[id]` : la fiche et son statut, et un formulaire d'import d'un fichier texte (`.txt`, 2 Mo au plus, vérifiés avant l'envoi) qui appelle `PUT /api/v1/livres/{id}/contenu` en multipart. Après l'import, le statut se rafraîchit jusqu'à « disponible », puis un lien mène à la fiche publique.
- Un rappel du format d'import : une ligne qui commence par `## ` ouvre chaque chapitre.

Vérification : lint et build ; importe `docs/exemple-livre.txt` avec le compte enseignant, puis vérifie que le livre apparaît dans le catalogue avec ses trois chapitres.

## F6 · La qualité de l'interface

Jalon F6 : la qualité de l'interface.

- Chaque page gère ses quatre états : chargement (`loading.tsx` et `Skeleton`), vide, erreur (`error.tsx`) et données ; la page « introuvable » est soignée.
- Accessibilité : tout se fait au clavier, le focus est visible, chaque champ a son `label`, le contraste atteint le niveau AA en clair et en sombre, et chaque page a son propre titre.
- La mise en page reste lisible de 360 à 1 440 px de large.
- Arrête la passerelle simulée et montre ce que voit alors l'utilisateur : un message clair, ni page blanche ni pile d'appels.

Vérification : lint et build ; liste les problèmes trouvés et corrigés. Termine par une revue de `apps/web` au regard du skill et du contrat : écarts, code mort, secrets, appels à la passerelle depuis le navigateur.

## B1 · Le service auth

Jalon B1 : le service auth. Applique les skills nestjs-service-mozart et donnees-mozart.

- Crée `apps/auth`, port 3101, avec la commande du skill.
- Base PostgreSQL `auth` : tables `utilisateurs` et `cles_jwt`, créées par des migrations TypeORM.
- Les trois routes du contrat : inscription, connexion et `moi`. `GET /api/v1/auth/moi` lit l'identité dans l'en-tête `x-utilisateur-id`, posé par la passerelle.
- Mots de passe hachés avec argon2id ; adresses enregistrées en minuscules ; un échec de connexion ne dit pas lequel des identifiants est faux.
- Jetons JWT RS256 signés avec jose : émetteur `mozart-auth`, audience `mozart`, durée 3 600 s, revendications `sub`, `role` et `nom`, en-tête `kid`. Au premier démarrage, le service crée sa paire de clés et la range dans `cles_jwt` ; il publie la clé publique sur `GET /.well-known/jwks.json`.
- Au démarrage, il crée le compte enseignant à partir de `ENSEIGNANT_EMAIL` et `ENSEIGNANT_MOT_DE_PASSE`, s'il n'existe pas.
- En développement, le service lit `apps/auth/.env`, que je crée moi-même : écris seulement le modèle `apps/auth/.env.exemple`.

Vérification : lint, build et tests ; puis, avec curl sur le port 3101, une inscription, une connexion et le JWKS.

## B2 · La passerelle

Jalon B2 : la passerelle, `apps/gateway`, port 8080. Applique les skills nestjs-service-mozart et passerelle-mozart.

- Routage des routes du contrat vers auth, catalogue, contenu et requetes avec http-proxy-middleware, en transmettant corps et réponses en flux, multipart et plages d'octets compris.
- Sur les routes réservées du contrat, vérification du jeton avec jose et le JWKS d'auth (`JWKS_URL`) : RS256 seulement, émetteur et audience vérifiés, clés en cache ; 401 sinon. Les routes publiques ne demandent pas de jeton. Les rôles, et donc les 403, restent vérifiés par les services.
- Identité : supprime les en-têtes `x-utilisateur-*` venus du client sur toutes les routes, puis ajoute `x-utilisateur-id` et `x-utilisateur-role` tirés du jeton vérifié.
- `x-request-id` : repris du client s'il est valide, créé sinon, transmis au service et renvoyé dans la réponse.
- Limite de débit avec `@nestjs/throttler` (`LIMITE_REQUETES_PAR_MINUTE`) ; 404 pour `/internal` et `/.well-known` ; délai de 10 s vers les services, et 502 ou 504 en Problem Details quand un service ne répond pas.

Vérification : lint, build et tests ; avec auth lancé, inscription et connexion par le port 8080, 401 avec un jeton falsifié, 404 sur `/internal`, et l'en-tête `x-request-id` dans chaque réponse.

## B3 · Le service catalogue

Jalon B3 : le service catalogue, `apps/catalogue`, port 3102. Applique les skills nestjs-service-mozart, donnees-mozart et kafka-evenements-mozart.

- Base PostgreSQL `catalogue` : table `livres`, créée par une migration, avec un index adapté à la recherche insensible à la casse sur le titre et l'auteur.
- Les routes du contrat : liste paginée des livres disponibles, triés par titre ; fiche d'un livre quel que soit son statut ; création réservée aux enseignants, en brouillon.
- Un consommateur de `mozart.contenu.importe`, groupe `catalogue` : il met à jour `nbChapitres` et `nbMots` et passe le livre à `disponible` ; un `livreId` inconnu est journalisé puis ignoré ; l'offset est validé après le traitement.

Vérification : lint, build et tests ; création d'un livre par la passerelle avec le jeton de l'enseignant ; puis publication à la main d'un événement `contenu.importe` de test, et le livre devient disponible.

## B4 · Le service contenu

Jalon B4 : le service contenu, `apps/contenu`, port 3103. Applique les skills nestjs-service-mozart, donnees-mozart et kafka-evenements-mozart.

- MongoDB `contenu` : collections `chapitres` et `resultats`, avec leurs index uniques, et le seau GridFS `audios`.
- `PUT /api/v1/livres/{id}/contenu`, réservé aux enseignants : un fichier multipart de 2 Mo au plus, en UTF-8, découpé en chapitres exactement comme le dit le contrat (titres `## `, page de titre ignorée, calcul de `nbMots`). Un nouvel import remplace l'ancien. Le service publie `contenu.importe` avec la clé `livreId`, puis répond 202.
- Lecture : la liste des chapitres (publique), le texte d'un chapitre, `GET /api/v1/resultats/{id}`, et `GET /api/v1/medias/{id}` en flux, avec les plages d'octets (206 et 416).
- Les routes internes pour traitement : lecture d'un chapitre ; enregistrement d'un résumé en JSON et d'un audio en multipart, idempotents sur `requeteId` (200 si le résultat existe déjà, 201 sinon).

Vérification : lint, build et tests, dont des tests du découpage en chapitres ; import de `docs/exemple-livre.txt` par la passerelle, et le livre devient disponible dans le catalogue ; un fichier WAV enregistré par la route interne, puis lu par plage d'octets.

## B5 · Le service requetes

Jalon B5 : le service requetes, `apps/requetes`, port 3104. Applique les skills nestjs-service-mozart, donnees-mozart et kafka-evenements-mozart.

- Base PostgreSQL `requetes` : tables `requetes` et `outbox`, créées par des migrations, avec un index unique sur l'utilisateur et la clé d'idempotence.
- `POST /api/v1/requetes` : validation, puis idempotence (même clé, même utilisateur : 200 et la demande existante) ; sinon, dans une seule transaction, la demande et son message `requete.soumise` dans l'outbox ; réponse 202 avec `Location`.
- `GET /api/v1/requetes`, les 50 demandes les plus récentes de l'utilisateur, et `GET /api/v1/requetes/{id}`, 404 si la demande n'est pas la sienne.
- Le relais de l'outbox : toutes les `OUTBOX_INTERVALLE_MS`, il publie dans l'ordre les messages en attente, avec la clé `requeteId`, puis les marque publiés. Si Kafka ne répond pas, les messages restent en attente.
- Un consommateur de `mozart.requetes.statuts`, groupe `requetes` : il n'applique un statut que s'il fait avancer la demande ; l'offset est validé après le traitement.

Vérification : lint, build et tests, dont ceux des transitions de statut et de l'idempotence ; une demande par la passerelle, puis son message lu dans le topic ; la même clé envoyée deux fois.

## B6 · Le service traitement

Jalon B6 : le service traitement, `apps/traitement`, port 3105 pour ses seules sondes de santé. Applique les skills nestjs-service-mozart et kafka-evenements-mozart.

- Un consommateur de `mozart.requetes.soumises`, groupe `traitement`, avec validation des offsets à la main.
- Pour chaque demande : publier `en_cours` ; lire le chapitre par la route interne de contenu ; produire le résultat ; l'enregistrer chez contenu ; publier `termine` avec `resultatId`, et `mediaId` pour un audio. Une erreur passagère est réessayée jusqu'à `TENTATIVES_MAX` fois, avec une attente croissante ; une erreur définitive, comme un chapitre introuvable, donne `echec` avec un message.
- Résumé : l'algorithme extractif des règles de traitement du PRD, écrit en fonctions pures et testé.
- Audio : `espeak-ng -v $VOIX_AUDIO --stdin -w <fichier>` sur les `AUDIO_MAX_CARACTERES` premiers caractères ; le WAV est envoyé à contenu en multipart. Si espeak-ng manque sur ma machine, le service le dit clairement au démarrage ; l'audio sera vérifié dans Docker au jalon B7.
- `DELAI_TRAITEMENT_MS` ajoute une attente au début de chaque traitement, pour que l'on voie les statuts changer.
- Idempotence : une demande déjà traitée ne produit jamais un second résultat.

Vérification : lint, build et tests ; avec les autres services lancés, une demande de résumé faite dans l'interface devient « terminée », et le groupe `traitement` n'a plus de retard.

## B7 · Les conteneurs et l'intégration

Jalon B7 : chaque application dans son conteneur, puis tout MOZART dans Docker.

- Un `Dockerfile` et un `.dockerignore` par application, sur le modèle des skills : l'image de traitement contient espeak-ng, celle de web utilise la sortie `standalone` de Next.js.
- Aucun secret dans les images : vérifie-le avec `docker history` et `docker image inspect`.
- `docker compose --profile app up -d --build` démarre tout, et chaque service devient « healthy ».
- L'interface tourne maintenant contre la vraie passerelle, à l'adresse `http://gateway:8080`.

Vérification : `docker compose ps`, puis un parcours complet dans le navigateur sur http://localhost:3000 : connexion, lecture, résumé, audio, import par l'enseignant.
