# Journal de bord de l'équipe

Une entrée par jalon, écrite au fil du travail, pas après coup. Ce journal fait partie de
l'évaluation : il montre comment vous avez piloté l'agent.

## Équipe
- Pilotes : Zakaria Laaniba pour l'interface (jalons F0 à F6) et les services contenu et
  requetes (jalons B4 et B5) ; Abdessamad Abdaoui pour l'infrastructure, les services auth et
  catalogue, la passerelle (jalons B0 à B3) et le service traitement (jalon B6).
- Responsable produit, services et qualité : Zakaria Laaniba, seul du 19 au 22 décembre 2026,
  pendant l'absence d'Abdessamad.
- Agent de code utilisé, et sa version : Claude Code 2.1.353
- Abdessamad a quitté l'équipe le 19 décembre 2026, après la fusion de F0, et l'a rejointe le
  22 décembre 2026.
## Modèle d'entrée

### Jalon F1 · L'accès à l'API et le catalogue (exemple)

- Date et durée : 12 décembre, 50 min.
- Qui pilotait : …
- Prompt : celui de `docs/prompts-jalons.md`, plus la précision « 12 livres par page ».
- Plan de l'agent : accepté après une correction (il voulait appeler la passerelle depuis
  un composant client).
- Ce que l'agent a fait : `lib/api/types.ts`, `lib/api/client.ts`, la page `/`.
- Erreurs repérées et corrections : un champ `couverture` inventé, retiré ; la recherche ne
  gardait pas la page dans l'adresse, corrigé.
- Vérifications lancées et résultat : lint, build ; recherche « PHARE », filtre « en ».
- Ce qui reste fragile : aucun test sur l'état d'erreur.
- Commit : `web: catalogue et accès à l'API`.


## Jalon F0 — Initialisation du frontend et thème MOZART

- Date : 19 décembre 2026
- Durée : environ 2,5 h, sur 1 jour (estimation d'après l'historique Git)
- Pilote : Zakaria Laaniba
- Reviewer prévu : Abdessamad
- Agent utilisé : Claude Code 2.1.353
- Branche : feat/f0-initialisation
- Prompt : `docs/META_PROMPT.md`, puis le prompt F0 de `docs/prompts-jalons.md`.

### Objectif

Initialiser l'application Next.js, configurer le thème
MOZART et construire la structure commune de l'interface.

### Pilotage de l'agent

Utilisation du META_PROMPT fourni par le professeur,
suivie de l'analyse des contrats, des Skills et du jalon F0.

Le plan de l'agent a été examiné avant le développement.
Les décisions concernant les versions, le thème sombre,
Sonner et les vérifications ont été validées.

### Travail réalisé

- Initialisation de Next.js, React et TypeScript.
- Configuration de Tailwind CSS et shadcn/ui avec Radix.
- Création du thème MOZART clair et sombre.
- Mise en place de l'en-tête et du pied de page.
- Création de la page d'accueil provisoire.
- Ajout de tests automatisés du thème.

### Difficultés et corrections

- Création du dossier parent apps/ manquant.
- Adaptation du préréglage shadcn à nova avec Radix.
- Suppression de partialPrefetching incompatible
  avec la désactivation de cacheComponents.
- Correction du débordement de navigation à 360 px.
- Compilation de Tailwind CSS 4 par `@tailwindcss/turbopack` (4.3.3, en
  `devDependencies`) et la règle `turbopack.rules` de `next.config.ts`, au lieu de
  `@tailwindcss/postcss` et d'un `postcss.config.mjs`. C'est l'installation par défaut de
  `create-next-app` 16.5, qui compile avec Turbopack : la documentation livrée
  (`node_modules/next/dist/docs/app/getting-started/css.md`) installe ce chargeur et
  l'ajoute à `turbopack.rules` pour `*.css`, et réserve PostCSS aux builds webpack ou
  Rspack. L'option `as: "*.css"` vient du README du paquet. Aucune version de la pile
  n'est changée (`tailwindcss` 4.3.3). Justification ajoutée le 22 décembre, lors du bilan
  de l'interface.
- Correction du style du lien d'évitement au clavier.
- Après le commit, `npm test` échouait sous Windows (0 test réussi) : avec
  `core.autocrlf=true`, Git extrayait `globals.css` en CRLF, et le test cherchait un
  marqueur écrit avec `\n`. Correction : le test normalise les fins de ligne, et un
  `.gitattributes` impose LF dans le dépôt (et pour les scripts `.sh` des conteneurs).
  Les 6 tests réussissent de nouveau.

### Vérifications effectuées

Résultats rapportés par Claude Code :

- npm run lint : réussi.
- npm run build : réussi.
- npm test : 6 tests réussis sur 6.
- Page d'accueil : HTTP 200.
- Vérification responsive à 360 et 1440 px.
- Vérification des thèmes clair et sombre.
- Vérification de la navigation au clavier.

Revue humaine de la configuration, des fichiers
principaux et du rendu visuel en mode sombre.

### Limites restantes

- Page de connexion prévue au jalon F3.
- Tests automatisés limités au thème.
- Absence de route de santé pour le frontend,
  conformément à l'interprétation retenue pour F0.

### Commit prévu

web: initialiser le projet et le thème MOZART


## Jalon F1 — Accès à l'API et catalogue

- Date : 19 et 20 décembre 2026
- Durée : environ 3 h, sur 2 jours (estimation d'après l'historique Git et l'horodatage des
  échanges avec l'agent)
- Pilote : Zakaria Laaniba
- Reviewer : revue indépendante par une session Claude Code distincte pour le lot 1 ;
  lots 2, 3a et 3b relus dans une conversation de conception séparée ; revue indépendante
  de tout F1 avant la PR
- Agent utilisé : Claude Code 2.1.353
- Branche : feat/f1-catalogue
- Prompt : `docs/META_PROMPT.md`, puis le prompt F1 de `docs/prompts-jalons.md`, avec nos
  précisions : une direction artistique exigeante (critique de F0, captures avant et
  après), le découpage en lots avec points de contrôle, la boucle de designer, la
  vérification de la pagination sur une passerelle simulée isolée.
- Plan de l'agent : accepté après corrections :
  - toiles des couvertures limitées à la palette ;
  - capitales espacées réservées aux métadonnées ;
  - typographie française ;
  - `error.tsx` minimal ;
  - point de contrôle visuel après les fondations ;
  - arrêt à chaque lot pour le commit.

### Changement d'équipe

Le 19 décembre, après la fusion de F0, Abdessamad a quitté l'équipe. Zakaria Laaniba est
désormais seul responsable du produit, des services et de la qualité. Le second regard
vient des revues décrites ci-dessus (champ « Reviewer »).

### Objectif

Brancher l'interface sur la passerelle (côté serveur uniquement) et afficher le
catalogue : recherche par titre ou auteur, filtre de langue, pagination, cartes conformes
au contrat, et tous les états de la page (vide, aucun résultat, erreur, chargement).

### Pilotage de l'agent

Plan validé avant le code, puis découpé en lots avec un point de contrôle à chacun
(captures à 360 et 1 440 px en clair et en sombre, lint, build, tests) :

- lot 1 : direction artistique (jetons, polices, marque, icône, couvertures) ;
- lot 2 : charte écrite, accès à l'API, paramètres du catalogue, langues ;
- lot 3a : la page du catalogue ;
- lot 3b : corrections visuelles, états de la page, transitions, pannes, clavier.

### La confusion Git

- Premier constat de l'agent, erroné : F0 ne serait pas dans `main`. La fusion `988fce3`
  (PR #2) y était.
- La branche `feat/f0-initialisation` a été supprimée sur GitHub après la fusion.
- Une branche `revert-2-feat/f0-initialisation` existait ; elle n'a jamais été fusionnée.
  Elle a depuis été supprimée, sur GitHub comme en local (constaté le 22 décembre, lors du
  bilan de l'interface).
- La PR « Revert » correspondante a été fermée.

### Fins de ligne

Sous Windows, `core.autocrlf=true` extrayait `globals.css` en CRLF et le test du thème
échouait. PR #3 : le test normalise les fins de ligne et `.gitattributes` impose LF.

### Revues

- Lot 1 : neuf corrections demandées (accessibilité, contrastes, typographie, test).
- Revue indépendante du lot 1 : six corrections (espaces fines écrites en clair dans le
  test, opacité de l'auteur, signet sans `pointer-events`, un cas de vélin figé, « ?! »
  et « !? », commentaire du mode sombre).
- Lot 3a : cinq corrections visibles sur les captures, faites en 3b : couvertures (toile
  et composition tirées de deux moitiés de l'empreinte, sarcelle allégée, trois couvertures
  distinctes pour les livres de démonstration, vérifié par un test), liseré clair en
  sombre, métadonnées sur deux lignes, en-tête compacté sous 640 px, pagination mobile en
  casse normale.
- Revue indépendante finale de tout F1 : rien de bloquant. Corrigés ensuite : une zone
  `role="status"` permanente pour annoncer les résultats, des liens d'état soulignés à
  l'encre (l'orange reste au signet et au repère de l'élément actif), l'exemple de ton de la
  charte aligné sur le vrai message, `app/not-found.tsx`, `useRef` dans le bouton
  « Réessayer », `aria-disabled` retiré d'un simple texte de la pagination.

### Écarts au plan

- `lib/api/http.ts` et `lib/api/validation.ts` ajoutés à côté de `client.ts`.
- La validation des réponses est passée dans `appelerJson`, avec un garde obligatoire.
- `"type": "module"` et `allowImportingTsExtensions` pour tester les modules purs avec
  `node --test`, sans dépendance.
- `bornesPage` supprimé (inutilisé) ; `PAGE_MAX` borne la page reçue dans l'adresse.
- Double redirection : adresse canonique, puis dernière page si la page dépasse.
- Pondération des toiles et des compositions de couverture ; icône redessinée.
- État « chargement » : `Suspense` avec une clé par recherche et un fondu
  (`ViewTransition`), coupé quand le mouvement réduit est demandé.
- `app/not-found.tsx` ajouté : une page 404 générique, dans le style des états.

### Vérifications effectuées

- Démonstrations du prompt, sur la passerelle simulée :
  - « phare » : « 1 livre pour « phare » », *Le Gardien du phare* (Hélène Marceau) ;
  - « introuvable » : « Aucun livre pour « introuvable » », avec le lien « Effacer la
    recherche » ;
  - `langue=en` : « 1 livre en anglais », *Letters from the Harbour* (Ada Whitcombe).
- La zone d'annonce `role="status"` reste la même d'une recherche à l'autre et son texte
  suit chaque résultat (vérifié par un observateur de mutations).
- Une adresse inconnue répond 404 avec `app/not-found.tsx`.
- `npm run lint` : réussi (code 0). `npm run build` : réussi. `npx tsc --noEmit` : sans
  erreur. `npm test` : 60 tests réussis sur 60.
- URL : majuscules, auteur, langue, page hors bornes, paramètres invalides (307 vers
  l'adresse canonique, sans boucle).
- Pagination éprouvée sur une passerelle simulée isolée (port 8081, 33 livres).
- Pannes, par un relais d'essai hors dépôt (port 8082) : passerelle arrêtée
  (« injoignable »), lente au-delà de 5 s (« tarde à répondre »), 503, réponse hors
  contrat, catalogue vide ; chaque erreur affiche la référence `x-request-id`.
- Revue au clavier : lien d'évitement, navigation, recherche, filtres, cartes, liens de
  sortie, bouton « Réessayer » (le focus passe ensuite au compte des résultats ou au titre
  de l'état) ; focus visible partout.

### Ce qui reste fragile

- Dans `Suspense`, la redirection vers la dernière page passe par une balise meta
  diffusée, pas par un 307.
- `/livres/{id}` et `/connexion` répondent 404 jusqu'à F2 et F3.
- Sur un petit catalogue, plusieurs livres peuvent partager la même toile.
- Délai fixe de 5 s vers la passerelle.
- Pagination éprouvée seulement sur la passerelle simulée.

### Commits

- `web: poser la direction artistique (jetons, polices, marque, icône, couvertures)`
- `docs: consigner la direction artistique de l'interface`
- `web: ajouter l'accès à l'API, les paramètres du catalogue et les langues`
- `docs: régler les points ouverts de la direction artistique`
- `web: afficher le catalogue (recherche, filtre de langue, pagination, cartes)`
- `35e2a34` `web: compléter les états du catalogue (vide, aucun résultat, erreur, chargement)`
- `ea0ada8` `docs: tenir la charte à jour et rédiger l'entrée F1 du journal`
- `web: appliquer la revue indépendante de F1 (annonce, liens, page 404)`


## Jalon F2 — La fiche du livre et le lecteur

- Date : 20 décembre 2026, début à 12 h 31
- Durée : environ 3 h, sur 2 jours (estimation d'après le journal, les commits et
  l'horodatage des échanges avec l'agent)
- Pilote : Zakaria Laaniba
- Reviewer : revue indépendante de tout F2 avant la PR (session Claude Code distincte) ;
  voir « Revue indépendante finale »
- Agent utilisé : Claude Code 2.1.353 (modèle Claude Opus 5.5)
- Branche : feat/f2-fiche-lecteur, créée depuis `main` à `4e41e93` (F1 et le journal de
  F0 et F1 fusionnés)
- Prompt : `docs/META_PROMPT.md`, puis le prompt F2 de `docs/prompts-jalons.md`, avec nos
  précisions :
  - la charte de F1 s'applique telle quelle ; F2 la prolonge (mise en page de lecture,
    table des matières, navigation entre chapitres), règles ajoutées une fois validées ;
  - la fiche comme une page de titre d'édition (grande couverture, métadonnées, résumé,
    table des matières), avec une durée de lecture dont l'hypothèse est explicite ;
  - le lecteur comme une vraie page de livre : Newsreader, 65 à 70 caractères par ligne,
    césure selon la langue, `lang` du livre, mode sombre « lecture du soir » ;
  - `lib/api` : livre, chapitres et texte d'un chapitre, validés, en parallèle ;
  - jeton du cookie `mozart_session` s'il existe ; une 401 mène à
    `/connexion?suivant=…`, sans rien construire de F3 ;
  - paragraphes reconstruits par une fonction pure testée ; `notFound()` pour un livre
    inconnu ou un numéro invalide ou hors bornes ; `generateMetadata` ;
  - rien de F3 ni de F4 (pas de résumé, pas d'audio, pas de session) ;
  - lot 1 (`lib/api` et la fiche), lot 2 (le lecteur), revue indépendante, PR ; à chaque
    point de contrôle : lint, build, tests, captures en clair et en sombre à 360 et
    1 440 px, critique de designer, message de commit, arrêt.
- Plan de l'agent : accepté le 20 décembre, avec ses six choix par défaut :
  - 401 : un état « Connectez-vous pour lire ce chapitre », avec un lien vers
    `/connexion?suivant=…`, sans redirection automatique (`/connexion` répond 404 jusqu'à
    F3 ; `proxy.ts` redirigera alors avant la page) ;
  - vrais 404 : pas de `loading.tsx` à la racine des routes, la page attend le livre et ses
    chapitres (appels publics), un `Suspense` local entoure ce qui est plus lent ;
  - un livre `brouillon` répond `notFound()` sur la fiche publique (EF-07 : invisible tant
    que son texte n'est pas importé). **À revoir en F5**, pour l'espace enseignant ;
  - durée de lecture : 200 mots par minute, hypothèse écrite dans la charte et le code ;
  - barre de progression en CSS seul ; ni réglage de taille du texte, ni raccourcis ;
  - lettrine avec retenue : premier paragraphe du chapitre seulement, deux ou trois lignes,
    en encre, seulement là où `initial-letter` est pris en charge, sans repli.
  - Précisions : captures du catalogue avant et après l'extraction de `Etat` et la prop
    `cible` du bouton « Réessayer » (deux fichiers de F1) ; à la fin des tests, cookie
    d'essai supprimé du navigateur et serveur du port 3999 arrêté ; les identifiants
    d'essai ne vivent que dans la mémoire de la passerelle simulée du port 8081.

### Lot 1 · `lib/api` et la fiche (20 décembre)

- Fait : `estChapitre`, `estChapitreTexte`, `estListe`, `estUuid` ; `lireLivre`,
  `listerChapitres`, `lireChapitre` (jeton du cookie `mozart_session`), mémorisées le temps
  d'une requête par `cache` de React ; `lib/livre.ts` (durées, nombres, numéro d'adresse) ;
  `lib/livre-charge.ts` (résultats qui ne rejettent pas) ; la fiche `/livres/[id]`, son
  `not-found.tsx`, ses états ; la section 12 de la charte, pour la fiche.
- F1 touché : `Etat`, `Reference` et `classeLienSortie` extraits dans `components/etat.tsx` ;
  prop `cible` du bouton « Réessayer ». Captures du catalogue à 1 440 px en clair, avant et
  après : « aucun résultat », fichiers identiques ; catalogue, aucune différence (une
  colonne de pixels sur deux comparée) ; l'erreur ne diffère que dans la ligne de la
  référence (`x-request-id`, nouvelle à chaque appel).
- Corrigé sur les captures : une colonne de durées inégales dans la table (« moins d'une
  minute » à côté de « 2 min ») remplacée par la forme courte « 1 min » ; « environ moins
  d'une minute » dans le colophon ; un blanc vide sous le colophon quand aucun chapitre
  n'existe.
- Retouches demandées au point de contrôle : note « Durée estimée à 200 mots par minute »
  retirée de la page (l'hypothèse reste dans la charte et le code) ; colophon sans unité
  qui répète l'étiquette (« Chapitres : 12 ») ; couverture collante vérifiée par une
  capture défilée ; « Catalogue » section courante sur `/livres/*` (`aria-current="true"`) ;
  journal du serveur : une réponse 4xx de la passerelle au niveau `info`, les pannes (5xx,
  délai, injoignable, hors contrat) en `erreur`, avec un test.
- Vérifications : lint, `tsc --noEmit`, build ; `npm test` 72 sur 72. Statuts sur la
  passerelle simulée isolée (8081, derrière un relais d'essai 8082) : fiche 200 ; brouillon,
  UUID inconnu et `abc` 404. `lang="en"` et titre de document sur la fiche anglaise.

Pause le 20 décembre à 13 h 25 : lot 1 (fiche) commité ; reste le lot 2 (lecteur), la
revue indépendante et la PR.

Reprise le 21 décembre à 11 h 29 : lot 2 (le lecteur).

### Lot 2 · le lecteur (21 décembre)

- Fait : `lib/lecture.ts` (paragraphes, lettrine, voisins d'un chapitre, adresses), testé ;
  `chargerTexte` dans `lib/livre-charge.ts` ; la page `/livres/[id]/lire/[numero]`, son
  `not-found.tsx`, `generateMetadata` ; `components/lecteur` (texte, fin de chapitre,
  états, squelette) ; le jeton `--lecture-encre` et son test à 7:1 ; la mise en page de
  lecture dans `globals.css` ; les règles du lecteur dans la section 12 de la charte.
- Aucun service, contrat, script ni version touché ; aucune dépendance ajoutée.
- Écart au plan : la barre de progression suit le défilement de la page
  (`scroll(root)`), et non celui du seul texte : sur un chapitre court, une chronologie
  liée au texte se remplissait à rebours (58 % alors que tout le texte était visible).
- Corrigé sur les captures : mesure de 76 signes à 1 440 px, ramenée à 67 (colonne de
  35,5 rem à 21 px ; 31,75 rem à 19 px, sans quoi 768 px aurait dépassé 80) ; filet
  vertical orphelin à côté de « Chapitre suivant » au premier chapitre ; séparateur
  « · » trop serré dans la ligne de durée.
- Vérifications : lint, `tsc --noEmit`, build ; `npm test` 88 sur 88 (72 + 14 pour
  `lib/lecture.ts` + 2 pour l'encre de lecture). Sur le build de production et la
  passerelle simulée isolée (8081, sans `.env`) : chapitres 1 et 4 en 200 ; numéro hors
  table, `0`, `01`, `abc`, `1.5`, brouillon, UUID inconnu, identifiant mal formé en 404.
  Sans session : l'état « Connectez-vous pour lire ce chapitre », lien
  `/connexion?suivant=%2Flivres%2F…%2Flire%2F1`, ni barre ni navigation. Avec le compte
  étudiant d'essai (identifiants aléatoires jamais affichés, cookie `HttpOnly` posé par la
  page locale du port 3999) : `rel="prev"` et `rel="next"`, clic sur le suivant puis le
  précédent (adresse, titre du document, retour en haut), pas de lettrine sur un chapitre
  ouvert par un dialogue, barre masquée en mouvement réduit. Mesure : médiane 67 signes à
  1 440 px (moyenne 66,4).
- Reste fragile : la césure n'a pas pu être vue (Chrome sans profil, sans dictionnaires) ;
  les guillemets droits de l'anglais ; le fondu enchaîné entre chapitres n'est pas visible
  sur une capture fixe, à regarder dans un vrai navigateur ; `/connexion` répond 404
  jusqu'à F3.
- Retouches demandées au point de contrôle : paragraphes aérés (blanc de 0,9 em, sans
  alinéa ; exigence du sujet), lettrine gardée ; marge haute de 2,5 rem en mobile, comme le
  catalogue, pour que la queue du signet ne touche plus le repère (12 px d'air à 360 px) ;
  navigation de fin : un seul composant pour les deux sens, titre voisin en Newsreader
  1,25 rem, blocs de 94 px (64 au moins). Mesure après retouche : médiane 67 signes à
  1 440 px (moyenne 66,9). Lint, build, `npm test` 88 sur 88.

### Revue indépendante finale (21 décembre)

- Aucun point bloquant. Quatre corrections faites :
  - césure sur l'auteur de la fiche (`hyphens-auto`), comme le dit la charte ;
  - `lireChapitre` : un texte dont `livreId` ou `numero` diffère de la demande est une
    réponse hors contrat (`ErreurApi` « reponse-invalide ») ; validateur
    `estChapitreTexteDe`, testé (UUID comparé sans tenir compte de la casse) ;
  - texte en 404 alors que la table annonce le chapitre : titre « Le texte de ce chapitre
    est indisponible », distinct de la vraie page 404 « Ce chapitre est introuvable » ;
  - ce journal (durée, revue, recette, PR).
- Trois suggestions écartées :
  - séquencer le texte après la table : l'appel parallèle est gardé, car le texte part en
    même temps que le livre et sa table, et un numéro hors table répond 404 avant que son
    résultat ne serve (il ne laisse aucun rejet non traité, `lib/livre-charge.ts`) ;
  - un test unitaire de la lecture de `cookies()` : elle dépend du contexte de requête de
    Next.js ; vérifiée plutôt par la recette en direct ci-dessous ;
  - modifier les skills du professeur (`.agents/skills/`, `.claude/skills/`) : ce sont des
    consignes du cours, laissées telles quelles.

### Recette de la session (21 décembre)

- Build de production, passerelle simulée isolée (8081, sans `.env`), compte étudiant
  d'essai aux identifiants aléatoires jamais affichés. Le contrôle est fait par la page
  locale du port 3999, qui garde le jeton en mémoire et ne renvoie que des booléens :
  - avec le cookie `mozart_session` : chapitre lu (200, texte affiché) ;
  - sans cookie : état « Connectez-vous pour lire ce chapitre » (200, aucune redirection) ;
  - jeton absent de la page HTML, du flux RSC et du journal du serveur Next.js (14 lignes,
    où l'appel au texte paraît en 200 avec session, en 401 sans).
- Lint, `tsc --noEmit`, build ; `npm test` 89 sur 89.

### PR

- `feat/f2-fiche-lecteur` vers `main` : la fiche (lot 1), le lecteur (lot 2), les
  corrections de la revue et ce journal. Fusionnée : PR #6, `129e280`.

### Commits

- `b0554ff` `web: ajouter la fiche du livre (lib/api, table des matières, états, vrais 404)`
- `2cd8b6e` `docs: noter la pause de F2 dans le journal (lot 1 fait, lot 2 à venir)`
- `fa1e7fa` `web: ajouter le lecteur de chapitre (paragraphes, mesure, états, vrais 404)`
- `115b709` `web: corriger F2 après la revue indépendante (césure, texte hors contrat, 404
  du texte)`


## Jalon F3 — L'authentification

- Date : 21 décembre 2026, début à 20 h 39
- Durée : environ 1 h 10, sur 1 jour, de 20 h 39 à 21 h 47 sans pause (estimation d'après
  le journal, les commits et l'horodatage des échanges avec l'agent)
- Pilote : Zakaria Laaniba
- Reviewer : revue indépendante de tout F3 avant la PR (session Claude Code distincte) ;
  voir « Revue indépendante finale »
- Agent utilisé : Claude Code 2.1.353 (modèle Claude Opus 5.5)
- Branche : feat/f3-authentification, créée depuis `main` à `129e280` (fusion de F2, PR #6)
- Prompt : `docs/META_PROMPT.md`, puis le prompt F3 de `docs/prompts-jalons.md`, avec nos
  précisions :
  - le professeur d'abord : son prompt, `AGENTS.md`, le skill et les contrats priment sur
    nos précisions et sur la charte ; tout écart est signalé ; une table de conformité à
    chaque point de contrôle et à la fin ;
  - cookie `mozart_session` exactement comme le skill (`httpOnly`, `sameSite: 'lax'`,
    `secure` si `COOKIE_SECURISE=true`, `maxAge` = `expireDans`, `path: '/'`) ; jeton
    jamais hors du serveur, jamais journalisé ;
  - `suivant` protégé contre la redirection ouverte (chemin interne seulement, fonction
    pure testée), conservé entre connexion et inscription ;
  - déconnexion par un bouton de formulaire et une Server Action, jamais par un lien ;
  - messages pour 409, 400, 401 (sans dire quel identifiant est faux) et la panne (avec
    référence) ; mot de passe jamais renvoyé dans l'état ni journalisé ;
  - validation HTML et serveur, la passerelle restant seule juge ;
  - `proxy.ts` : seulement la présence du cookie ; `/auth/moi` une fois par requête, sans
    décoder le jeton, l'en-tête dégradé en « Connexion » en cas d'échec ;
  - menu accessible au clavier ; utilisateur déjà connecté sur `/connexion` ;
  - design : charte prolongée (formulaires, champs, erreurs, menu d'utilisateur), sans
    carte centrée générique ;
  - lot 1 (session et pages), lot 2 (en-tête, menu, déconnexion), revue indépendante, PR ;
    passerelle simulée isolée (port 8081, sans `.env`), comptes d'essai aux mots de passe
    aléatoires jamais affichés ; à chaque point de contrôle : lint, build, tests, captures
    en clair et en sombre à 360 et 1 440 px, critique de designer, charte et journal,
    message de commit, arrêt ;
  - rien de F4 ni au-delà.
- Plan de l'agent : rendu le 21 décembre, accepté avec ses six recommandations :
  - connexion automatique après l'inscription (inscription, puis connexion dans la même
    action) ; si la connexion échoue, le compte est annoncé créé et un lien mène à la
    connexion, `suivant` conservé, l'adresse jamais dans l'URL ;
  - un utilisateur déjà connecté qui ouvre `/connexion` ou `/inscription` est redirigé vers
    `suivant` (assaini) ou l'accueil, seulement si `/auth/moi` confirme la session ; sinon
    (cookie expiré, passerelle en panne), le formulaire s'affiche ;
  - menu d'utilisateur : le DropdownMenu Radix déjà présent dans `components/ui` ;
  - après la déconnexion : l'accueil ;
  - mot de passe : un bouton texte « Afficher » / « Masquer », pas d'icône ;
  - pas de lien « Inscription » dans l'en-tête déconnecté.
  - Correction demandée : l'interface ne valide que ce qu'imposent le contrat et le PRD
    (adresse valide, mot de passe de 8 caractères au moins, nom non vide) ; les bornes de
    128 et 100 caractères, propres à la passerelle simulée, sont retirées ; pour le reste,
    la 400 de la passerelle fait foi (« Certains champs n’ont pas été acceptés »).
  - Écarts signalés et acceptés : l'état 401 du lecteur (F2) reste pour un cookie présent
    mais refusé ; la passerelle simulée est lancée avec un compte enseignant aux
    identifiants aléatoires passés par l'environnement, pour que rien ne s'affiche ;
    `/sante/pret` est sans objet pour `apps/web` (comme en F0) ; `adresseConnexion` quitte
    `lib/lecture.ts` (F2) pour `lib/session/`.

### Lot 1 · la session et les deux pages (21 décembre)

- Fait :
  - `lib/session/suivant.ts` : `cheminSuivant()` (chemin interne seulement, sinon l'accueil),
    `adresseConnexion()` (déplacée de `lib/lecture.ts`), `adresseInscription()` ;
  - `lib/session/protection.ts` (pages protégées, décision du proxy) et `proxy.ts` ;
  - `lib/session/cookie.ts` (options du skill) et `lib/session/formulaires.ts` (validation
    limitée au contrat et au PRD, erreurs affichées, mot de passe jamais dans l'état) ;
  - `lib/session/actions.ts` : `seConnecter`, `sInscrire` (connexion automatique),
    `seDeconnecter` (prête pour le lot 2) ;
  - `lib/api` : POST JSON dans `appelerJson` (corps jamais journalisé), `estUtilisateur`,
    `estSession`, `inscrire`, `connecter`, `utilisateurCourant` (`cache` de React, sans
    décoder le jeton, `null` sur 401 ou panne) ;
  - les pages `/connexion` et `/inscription`, `components/session/` ; la mise en page
    d'une colonne (`PageSession`, avec `.page-session-formulaire` et
    `.page-session-sortie` dans `globals.css`), d'abord sur deux colonnes à 1 024 px, puis
    ramenée à une seule à la demande (voir les retouches) ; la section 13 de la charte, et la section 12 mise à jour (l'état 401
    du lecteur ne sert plus qu'à un cookie refusé).
- F2 touché : `components/lecteur/etats.tsx` (import d'`adresseConnexion`), commentaire de la
  page du lecteur, `tests/lecture.test.mjs` (le test d'`adresseConnexion` passe dans
  `tests/suivant.test.mjs`). Aucun service, contrat, script, skill ni version touché ;
  aucune dépendance ajoutée.
- Écart à signaler : les formulaires portent `noValidate`. Les contraintes HTML restent
  déclarées (`type="email"`, `required`, `minLength`), mais les messages viennent du
  serveur, dans le ton du site, reliés au champ, avec le focus géré.
- Corrigé sur les captures : le filet rouge de l'erreur du formulaire doublait le filet
  d'encre (désormais un titre en rouge brique, puis un filet fin) ; l'aide « 8 caractères
  au moins. » répétait le message d'erreur (l'erreur remplace désormais l'aide).
- Vérifications : lint (code 0), `tsc --noEmit` (sans erreur), build ; `npm test` 161 sur
  161. Sur le build de production (port 3000) et la passerelle simulée isolée (8081, sans
  `.env`, compte enseignant aux identifiants aléatoires passés par l'environnement) :
  - `curl -I` : `/livres/{id}/lire/1`, `/livres/{id}/lire/2?depuis=fiche`, `/demandes`,
    `/enseignant/livres` sans cookie → 307 vers `/connexion?suivant=…` (chemin et requête) ;
    avec un cookie → 200 ; `/`, la fiche, `/connexion`, `/inscription` → 200 ;
  - parcours dans Chrome sans tête (outil d'essai hors dépôt, mots de passe aléatoires
    jamais affichés), 34 vérifications sur 34 : inscription → connexion automatique → le
    chapitre demandé est lu ; cookie `httpOnly`, `SameSite=Lax`, `path=/`, non `secure` en
    HTTP, 3 600 s ; jeton absent de `document.cookie`, du HTML et du flux RSC ; déjà
    connecté → `suivant` ; cookie refusé → formulaire affiché ; `suivant` piégé
    (`//exemple.com`, `https://exemple.com`, `/\exemple.com`, `/<tab>/exemple.com`) et champ
    caché falsifié → l'accueil ; 401, 409, erreurs de champ et 400 de la passerelle, avec le
    focus attendu ;
  - journal du serveur Next.js : aucun jeton (`eyJ`), aucun `Bearer`, aucun mot de passe,
    aucune adresse d'essai ; les appels d'authentification n'y figurent que par leur
    méthode, leur chemin et leur statut.
- Reste fragile : l'en-tête ne montre pas encore l'utilisateur (lot 2).
- Retouches demandées au point de contrôle (`noValidate` accepté) :
  - à 360 px, le signet touchait presque le titre : la page reprend le conteneur et la marge
    haute du catalogue (2,5 rem en mobile) ; 12 px mesurés entre la queue du signet et le
    titre, comme au catalogue ;
  - une seule colonne de 28 rem, alignée à gauche, à toutes les largeurs (titre, phrase,
    filet, formulaire, sortie), comme les états et la page 404 : la colonne vide de gauche
    déséquilibrait la page à 1 440 px ; section 13 de la charte mise à jour ;
  - erreur 401 : le focus va sur le titre de l'erreur, contour resserré au texte (`w-fit`),
    et non sur tout le bloc.
  - Vérifications après retouche : lint, `tsc --noEmit`, build ; `npm test` 161 sur 161 ;
    36 vérifications sur 36 dans le navigateur (dont l'écart du signet et la colonne de
    448 px alignée sur le titre à 1 440 px) ; captures de la connexion, de l'erreur 401 et
    de l'inscription, en clair et en sombre, à 360 et 1 440 px.
- Processus arrêtés à la fin du lot : passerelle simulée (8081), `next start` (3000),
  Chrome sans tête ; identifiants d'essai supprimés.

### Lot 2 · l'en-tête connecté, le menu et la déconnexion (21 décembre)

- Fait :
  - `components/en-tete.tsx` : composant serveur asynchrone ; `utilisateurCourant()`
    (`/auth/moi`, une fois par requête) ; le nom et son menu, ou « Connexion » (section
    courante aussi sur `/inscription`, `aria-current="true"`) ; le formulaire de
    déconnexion (`seDeconnecter`), hors du portail du menu ;
  - `components/session/menu-utilisateur.tsx` : le DropdownMenu Radix de `components/ui`,
    composé (« Mes demandes », « Espace enseignant » pour un enseignant seulement,
    « Se déconnecter » en bouton de formulaire) ; le panneau pend sous le double filet,
    aligné sur la marge du contenu ;
  - `globals.css` : le panneau du menu (fiche, sans ombre, fondu sans zoom ni glissement) ;
    la charte (sections 5 et 13).
- Aucun service, contrat, script, skill ni version touché ; aucune dépendance ajoutée. La
  page 404 générique devient dynamique (l'en-tête lit le cookie) : attendu, les pages
  dépendent de la session.
- Corrigé sur les captures : le panneau recouvrait le double filet de l'en-tête (il pend
  désormais dessous, 2 px d'air) ; en mobile, il touchait le bord gauche de l'écran
  (16 px de marge) ; à 1 440 px, il débordait de 12 px la marge droite du contenu (aligné).
- Vérifications : lint (code 0), `tsc --noEmit`, build ; `npm test` 161 sur 161. Sur le
  build de production (3000) et la passerelle simulée isolée (8081, sans `.env`, compte
  enseignant aux identifiants aléatoires passés par l'environnement), 29 vérifications sur
  29 dans Chrome sans tête :
  - démonstration du professeur : créer un compte (l'en-tête montre le nom sans recharger),
    se connecter (`suivant` = chapitre), lire le chapitre, se déconnecter (l'accueil, le
    cookie a disparu, « Connexion » revient, la page protégée redirige de nouveau) ;
  - menu étudiant (« Mes demandes », « Se déconnecter ») et menu enseignant (avec
    « Espace enseignant », vers `/enseignant/livres`, et la mention « Enseignant ») ;
  - clavier : Entrée, Espace et flèche bas ouvrent le menu ; flèches ; Échap ferme et rend
    le focus au déclencheur ; Entrée sur « Se déconnecter » déconnecte ;
  - cookie refusé (passerelle redémarrée, nouvelle clé) : la page répond 200, l'en-tête
    affiche « Connexion » ; passerelle arrêtée : « Connexion » et l'état d'erreur du
    catalogue ;
  - recette du lot 1 relancée : 36 sur 36 ; journal du serveur Next.js (157 lignes) sans
    jeton, `Bearer`, mot de passe ni adresse d'essai.
- Captures (en-tête connecté, menus étudiant et enseignant ouverts, `/inscription` avec
  « Connexion » actif ; clair et sombre, 360 et 1 440 px) : 16 fichiers.
- Reste fragile : l'en-tête d'une page déjà affichée ne voit pas l'expiration du jeton
  avant la navigation suivante ; le menu ne s'ouvre pas sans JavaScript (le formulaire de
  déconnexion reste dans la page) ; le jeton reste valable jusqu'à son expiration après la
  déconnexion (pas de révocation dans le contrat) ; « Mes demandes » et « Espace
  enseignant » répondent 404 jusqu'en F4 et F5.
- Processus arrêtés à la fin du lot : passerelles simulées, `next start`, Chrome sans tête ;
  identifiants d'essai supprimés.

### Revue indépendante finale (21 décembre)

- Aucun point bloquant. Corrections faites :
  - ce journal : durée, mise en page réelle des pages de session, revue, PR ;
  - `lib/api/http.ts` : commentaire d'en-tête recoupé (une ligne de 162 caractères) ;
  - `classeChamp`, `estPageSession` et `erreurDePanne` rendus locaux (ils n'étaient
    utilisés que dans leur module).
- Notés pour F6 :
  - point 6 : `aria-current="true"` sur le bouton du menu (section courante sur
    `/demandes` et `/enseignant/*`) ; l'annonce est à vérifier avec NVDA ;
  - point 7 : aucun test automatisé de l'en-tête (connecté, visiteur, cookie refusé) ; il
    n'est vérifié que par la recette dans le navigateur.
- Vérifications après correction : lint, `tsc --noEmit`, build ; `npm test` 161 sur 161.

### PR

- `feat/f3-authentification` vers `main` : la session et les pages (lot 1), l'en-tête, le
  menu et la déconnexion (lot 2), les corrections de la revue et ce journal. Fusionnée :
  PR #7, `8bbe4c7`.

### Commits

- `684baf9` `web: ajouter la connexion, l'inscription et la protection des pages (F3, lot 1)`
- `046524b` `web: afficher l'utilisateur connecté, son menu et la déconnexion (F3, lot 2)`
- `774314d` `web: appliquer la revue indépendante de F3 (journal, commentaire, exports locaux)`


## Jalon F4 — Les demandes et l'audio

- Date : 21 décembre 2026, début à 21 h 53
- Durée : environ 1 h 30, sur 1 jour, de 21 h 53 à 23 h 23 (lots 1 et 2, retouches et revue)
- Pilote : Zakaria Laaniba
- Reviewer : revue indépendante de tout F4 avant la PR (session Claude Code distincte)
- Agent utilisé : Claude Code 2.1.353 (modèle Claude Opus 5.5)
- Branche : feat/f4-demandes-audio, créée depuis `main` à `8bbe4c7` (fusion de F3, PR #7)
- Prompt : `docs/META_PROMPT.md`, puis le prompt F4 de `docs/prompts-jalons.md`, avec nos
  précisions :
  - le professeur d'abord : son prompt, `AGENTS.md`, le skill et les contrats priment sur
    nos précisions et sur la charte ; tout écart est signalé ; une table de conformité à
    chaque point de contrôle et à la fin ;
  - `Idempotency-Key` (`crypto.randomUUID()`) créée côté serveur au rendu du formulaire,
    dans un champ caché, jamais au clic ; état d'envoi sur le bouton ;
  - Server Action : `livreId` (UUID), `chapitre` (entier ≥ 1) et `type` (`RESUME` ou
    `AUDIO`) validés avant l'appel ; erreurs dans la charte ; `redirect()` hors des `try` ;
  - `/demandes` : chaque livre lu une seule fois par requête (sans doublon, en parallèle),
    livre introuvable sans casser la page ; `router.refresh()` toutes les 2 s, seulement
    tant qu'une demande est en attente ou en cours, suspendu quand l'onglet est caché ;
    `aria-live` pour les seuls changements de statut ; pas de relecture de tous les
    résultats à chaque rafraîchissement ;
  - échec : le champ `erreur` affiché ;
  - `/medias/[id]` : `mediaId` de 24 caractères hexadécimaux (sinon 404), jeton du cookie,
    `Range` relayé, statut et en-têtes du skill, corps en flux, 401 sans session ; avance
    et retour dans l'audio (EF-06) ;
  - design : charte prolongée (boutons de demande, registre `/demandes`, badges de statut
    jamais portés par la couleur seule ni en orange, résumé composé comme un texte de
    lecture, lecteur audio natif cadré en clair et en sombre) ;
  - lot 1 (accès à l'API, boutons, `/demandes` et rafraîchissement), lot 2 (résumé,
    `/medias/[id]`, lecteur audio, échec), revue indépendante, PR ; passerelle simulée
    isolée (port 8081, sans `.env`), compte d'essai au mot de passe aléatoire jamais
    affiché ; à chaque point de contrôle : lint, `tsc`, build, tests, captures en clair et
    en sombre à 360 et 1 440 px, critique de designer, charte et journal, message de
    commit, arrêt ;
  - rien de F5 ni au-delà.
- Plan de l'agent : rendu le 21 décembre, accepté avec ces décisions :
  - boutons de demande sous l'ouverture du chapitre, avant le texte (on résume ou on
    écoute au lieu de lire) ; deux formulaires, une clé chacun ;
  - après l'envoi, `/demandes?nouvelle=<id>` : la demande envoyée reçoit
    `aria-current="true"` et le focus, avec un repère en encre (pas en orange) ;
  - **pas de mémoire serveur des résultats** : le skill impose `cache: 'no-store'` ; les
    résultats sont relus à chaque rafraîchissement, qui s'arrête dès qu'aucune demande
    n'est active ;
  - résumé affiché en entier ; audio en `preload="metadata"` ;
  - **écart résolu, le professeur prime** : le skill réserve `--mise-en-avant` aux
    « badges, statuts », alors que la charte réservait l'orange à « où l'on est ». Le badge
    « En cours » est donc plein orange, avec un texte d'encre très sombre (4,5:1 au moins,
    testé), jamais de texte orange sur le papier ; les autres statuts : filet (en attente),
    plein pétrole (terminée), rouge brique (échec). La charte est mise à jour : l'orange
    marque « où l'on est » et « ce qui est en cours » ;
  - échec démontré par une requête directe à la passerelle d'essai, jeton jamais affiché
    (la passerelle simulée ne fait échouer qu'un chapitre inexistant, que l'interface
    n'envoie pas).

### Lot 1 · accès à l'API, boutons de demande, `/demandes` et suivi (21 décembre)

- Fait :
  - `lib/api` : option `entetes` dans `appelerJson` (Idempotency-Key, jamais journalisée) ;
    `CorpsRequete` ; `estRequete`, `estIdMongo`, `estTypeRequete`, `estStatutRequete` ;
    `creerRequete` (jeton du cookie, clé dans l'en-tête), `listerRequetes` ;
  - `lib/demandes/formulaire.ts` (champs cachés revalidés : UUID, chapitre entier ≥ 1 sans
    zéro de tête, type, clé UUID ; erreurs 401, 400, panne), `lib/demandes/actions.ts`
    (Server Action `demander`, `redirect()` hors du `try`), `lib/demandes/statut.ts`
    (libellés, demandes actives, livres sans doublon, tri, annonces, date),
    `lib/demandes/charge.ts` (la liste, puis chaque livre une fois, en parallèle) ;
  - `components/demandes/` : les deux formulaires (une clé chacun), le registre, le badge,
    le suivi (`router.refresh()`, annonces, focus), les états ; `app/demandes/page.tsx`
    et `loading.tsx` ; la section 14 de la charte, et les sections 1 et 3 (orange).
- Autres jalons touchés (signalés) : `lib/api/http.ts` (F1, option `entetes`) ; la page du
  lecteur (F2, les demandes sous l'ouverture) ; `lib/livre-charge.ts` (F2, `resultat`
  exporté) ; `lib/session/formulaires.ts` (F3, `erreurDePanne` exportée de nouveau, pour
  les pannes d'une demande). Aucun service, contrat, script, skill ni version touché ;
  aucune dépendance ajoutée.
- Corrigé sur les captures : à 360 px, les deux boutons s'empilaient avec des largeurs
  inégales (bord en dents de scie) ; ils ont désormais la même largeur (177 px mesurés),
  et tiennent sur une ligne dès 480 px.
- Vérifications : lint (code 0), `tsc --noEmit` (sans erreur), build ; `npm test` 181 sur
  181 (19 nouveaux dans `tests/demandes.test.mjs`, 1 pour les badges dans
  `tests/theme.test.mjs`). Sur le build de production (3000) et la passerelle simulée
  isolée (8081, sans `.env`, traitement de 3 s), derrière un relais d'essai hors dépôt
  (8082), avec un compte étudiant aux identifiants aléatoires jamais affichés : 25
  vérifications sur 25 dans Chrome sans tête, dont :
  - boutons sous l'ouverture, avant le texte, `lang="fr"` ; deux clés UUID distinctes,
    nouvelles à chaque affichage ;
  - résumé : `/demandes?nouvelle=<id>`, `aria-current`, focus sur son titre ;
    « en_attente → en_cours → termine » sans recharger ; annonces « … : en cours. » puis
    « … : terminée. » ; un seul POST ;
  - double clic réel (deux pressions de souris) sur « Écouter ce chapitre » : une seule
    demande d'audio dans la liste ; la passerelle n'a vu qu'un POST (202) ; même clé
    envoyée deux fois directement : 202 puis 200, même demande ;
  - suivi arrêté une fois tout terminé (aucun GET en 5 s) ; onglet caché : aucun
    rafraîchissement ; retour : rafraîchissement immédiat ;
  - échec par une requête directe (chapitre 99, jeton jamais affiché) : badge « Échec » ;
  - champ caché falsifié : erreur, focus, aucun POST ; cookie refusé : pas de bouton, et
    `/demandes` invite à se connecter ;
  - journal du serveur Next.js : ni jeton, ni `Bearer`, ni clé d'idempotence.
- Captures (12, dans le scratchpad `f4-lot1\`) : boutons de demande, `/demandes` avec les
  quatre statuts, état vide ; clair et sombre, 360 et 1 440 px. Pour les quatre statuts à
  la fois, la passerelle traitait en 90 s et le relais d'essai figeait une demande « en
  attente » (la passerelle simulée la fait passer en cours après 500 ms) ; les trois
  autres statuts sont réels.
- Reste fragile : les dates sont rendues dans un fuseau supposé (`Africa/Casablanca`) ;
  une demande créée ailleurs (autre onglet) n'apparaît qu'au prochain rendu si aucune
  n'est active ; si la passerelle tombe pendant le suivi, l'état d'erreur remplace le
  registre et le suivi s'arrête (« Réessayer ») ; l'annonce `aria-live` reste à écouter
  avec NVDA (F6).
- Processus arrêtés à la fin du lot : passerelles simulées, relais, `next start`, Chrome
  sans tête ; identifiants d'essai disparus avec la passerelle (en mémoire).
- Retouches demandées au point de contrôle :
  - badge « En cours » : le texte paraissait clair sur l'orange à taille réelle. Couleur
    calculée dans le DOM du build de production : texte `rgb(42, 18, 6)` (#2A1206,
    `--mise-en-avant-foreground`) sur `rgb(232, 116, 59)` en clair, 5,89:1 ; sur
    `rgb(245, 139, 75)` en sombre, 7,31:1. Un agrandissement de la capture montre bien
    un texte d'encre : l'impression venait du lissage d'un texte de 13 px sur l'orange.
    Couleur inchangée ; le test du thème la vérifie déjà dans les deux thèmes ;
  - heures : « 22 h 24 », le « h » en minuscule. `dateDemande()` rend désormais le jour
    et l'heure séparément ; l'heure porte `normal-case` et échappe aux capitales.
  - Vérifications après retouche : lint, `tsc --noEmit`, build ; `npm test` 181 sur 181 ;
    captures `demandes-statuts-*` refaites (clair et sombre, 360 et 1 440 px). Texte
    relevé dans le DOM : « 21 DÉC. · 22 h 40 ».

### Lot 2 · résumé, `/medias/[id]`, lecteur audio et échec (21 décembre)

- Fait :
  - `lib/api` : `estResultatDe(requete)` (le résultat de cette demande-là : identifiant,
    demande, livre, chapitre, type ; `texte` pour un résumé, `mediaId` de 24 caractères
    hexadécimaux pour un audio) ; `lireResultat` (`cache: 'no-store'`, pas de mémoire
    serveur) ; `GATEWAY_URL` exportée pour la route ;
  - `lib/demandes/charge.ts` : `chargerResultatsDe`, en parallèle avec les livres ;
  - `lib/medias/relais.ts` (module pur, testé) et `app/medias/[id]/route.ts` : identifiant
    mal formé → 404 sans appel ; sans cookie → 401 sans appel (Problem Details) ; jeton et
    `Range` (de forme `bytes=…`) relayés ; statut et en-têtes `content-type`,
    `content-range`, `accept-ranges` (et `x-request-id`) renvoyés, aucun autre ; corps
    **en flux** (`new Response(amont.body)`, jamais lu en mémoire) ; délai de 5 s sur les
    seuls en-têtes ; signal du navigateur relayé (un saut annule l'ancien flux) ; une ligne
    de journal par relais, avec la plage et le statut, sans jeton ;
  - `components/demandes/resultat-demande.tsx` : le résumé, le lecteur `<audio controls
    preload="metadata">`, la raison d'un échec, un résultat illisible ; le registre et la
    page les branchent ;
  - badges de statut en graisse 600 (demande du point de contrôle) ; charte, section 14.
- Autres jalons touchés : aucun en dehors de F4 (seul `lib/api/client.ts` exporte
  désormais `GATEWAY_URL`). Aucun service, contrat, script, skill ni version touché ;
  aucune dépendance ajoutée.
- **Écart à signaler (le cadre contre le skill)** : le skill demande de renvoyer
  `content-length`. Next.js 16.5 le retire de toute réponse d'un Route Handler
  (`node_modules/next/dist/server/send-response.js`, liste `FORBIDDEN_HEADERS` :
  `content-length`, `content-encoding`, `transfer-encoding`, parce que `fetch` peut avoir
  décompressé le corps). Le relais le pose bien sur sa `Response` (test unitaire), mais le
  navigateur reçoit `transfer-encoding: chunked`. Conséquences mesurées : aucune sur
  l'écoute, l'avance ni le retour (le navigateur connaît la taille par `content-range`, et
  une réponse 206 la porte toujours) ; sans `Range`, la taille totale n'est pas annoncée
  d'avance. Rien n'a été contourné (ni écriture directe dans la réponse Node, ni
  modification de Next.js). Corrections possibles, à décider : accepter l'écart et le noter
  dans le skill ; ou servir l'audio par une réécriture de `next.config.ts` vers la
  passerelle, qui ne pourrait plus ajouter le jeton du cookie (donc non conforme).
- Vérifications : lint (code 0), `tsc --noEmit` (sans erreur), build (`ƒ /medias/[id]`) ;
  `npm test` 194 sur 194 (13 nouveaux dans `tests/medias.test.mjs`). Sur le build de
  production (3000) et la passerelle simulée isolée (8081, sans `.env`, traitement de 3 s),
  compte étudiant aux identifiants aléatoires jamais affichés, 26 vérifications sur 26
  dans Chrome sans tête et par `fetch` :
  - démonstration du professeur : « Résumer ce chapitre » → `en_attente → en_cours →
    termine` → le résumé affiché (Newsreader, `lang` du livre), lu par
    `GET /api/v1/resultats/{id}` ; double clic réel sur « Écouter ce chapitre » → une
    seule demande d'audio (la passerelle n'a vu qu'un POST, 202) → « Terminée » → lecteur
    `<audio controls preload="metadata" src="/medias/{mediaId}">` ; même clé envoyée deux
    fois directement : 202 puis 200, même demande ;
  - écoute : durée connue avant la lecture (6,80 s) ; la position avance (0,32 s) ; avance
    à 75 % (5,39 s), retour à 20 % (1,66 s), aucune erreur du lecteur ; le navigateur a lu
    le fichier par `Range: bytes=0-` (206) ;
  - route en direct : sans `Range`, 200 et les 108 844 octets en flux ;
    `bytes=0-1023` → 206, `content-range: bytes 0-1023/108844` ; avance `bytes=54422-` →
    206, `bytes 54422-108843/108844` ; plage impossible → 416, `bytes */108844` ; sans
    session → 401 (Problem Details, pas de redirection) ; identifiants mal formés → 404 ;
    média inconnu → 404 relayé ; ni `set-cookie` ni en-tête interne relayé ;
  - échec par une requête directe (chapitre 99, jeton jamais affiché) : `en_attente →
    en_cours → echec`, « Raison : Chapitre introuvable. » ;
  - plus aucune relecture des résultats une fois tout terminé ; journal du serveur
    Next.js sans jeton ni `Bearer` ;
  - recette du lot 1 relancée sur ce build : 25 sur 25.
- Corrigé pendant la recette (outils d'essai, pas l'application) : la taille du fichier
  est lue dans `content-range` (voir l'écart) ; le Chrome sans tête met environ 1 s à
  ouvrir sa sortie audio avant que la position n'avance.
- Captures (4, dans le scratchpad `f4-lot2\`) : un résumé terminé, un audio terminé, un
  échec, sur une même page ; clair et sombre, 360 et 1 440 px ; colonne des résultats de
  328 et 560 px, `color-scheme` du lecteur clair puis sombre, badges en 600, aucun
  défilement horizontal (mesurés).
- Reste fragile : l'écart `content-length` ; le fichier audio d'essai (108 Ko) est chargé
  d'un coup, si bien que l'avance dans le navigateur ne produit pas de nouvelle requête
  206 (elle est montrée par la route en direct) ; un long résumé allonge beaucoup le
  registre (50 demandes au plus) ; les résultats sont relus toutes les 2 s tant qu'une
  demande avance.
- Processus arrêtés à la fin du lot : passerelle simulée, `next start`, Chrome sans tête ;
  identifiants d'essai disparus avec la passerelle (en mémoire).

### Revue indépendante de F4 (21 décembre)

- Rien de bloquant ; corrigé :
  - `lib/session/formulaires.ts` : l'ancien commentaire JSDoc d'`erreurDePanne`, en double,
    supprimé ;
  - **décision qui remplace une précision du plan** : le plan accepté disait « pas de
    relecture de tous les résultats à chaque rafraîchissement » (section « Plan de
    l'agent », point `/demandes`). Elle est remplacée par : « relire les résultats à chaque
    rafraîchissement », imposé par `cache: 'no-store'` (skill), sans mémoire serveur ; ces
    lectures cessent avec le suivi, dès qu'aucune demande n'est active ;
  - EF-05 (changement visible en moins de 2 s) : `chargerResultatsDe` lance les lectures
    sans les attendre ; chaque entrée terminée attend la sienne sous un `Suspense`
    (« Chargement du résumé… » ou « Chargement de la version audio… » en attendant), et
    la raison d'un échec, qui ne demande aucun appel, s'affiche tout de suite ;
  - `relais.ts` : la réponse 499 (abandon du navigateur) porte le `x-request-id` ; tests
    du délai dépassé (504, Problem Details, avant le délai de la passerelle muette) et de
    l'abandon (499, sans corps) ;
  - `tests/theme.test.mjs` : contraste non textuel (3:1, WCAG 1.4.11) du filet du badge
    « En attente » (`currentColor`, donc `--muted-foreground`) sur le papier et la
    feuille, dans les deux thèmes.
- Vérifié avec un résultat lent (relais d'essai, 4 s par `GET /api/v1/resultats/{id}`,
  build de production, passerelle simulée isolée) :
  - premier affichage : badge à 382 ms, « Chargement du résumé… » au même instant, résumé
    à 4,2 s, à sa place ;
  - suivi (traitement de 12 s) : « Terminée » 0,9 à 1,3 s après la passerelle, sans les
    4 s des résultats (avant ce changement, chaque rafraîchissement attendait tous les
    résultats) ;
  - **limite constatée** : un résultat plus lent que la période du suivi (2 s) est relancé
    par chaque rafraîchissement et n'apparaît qu'une fois le suivi arrêté (ici 4,3 s après
    « Terminée ») ; il ne repasse jamais par « Chargement… » une fois affiché. Avec la
    passerelle simulée sans retard, il paraît au premier rendu ;
  - recettes rejouées sur ce build : lot 1, 25 sur 25 ; lot 2, 26 sur 26.
- Bouton Retour : revenir sur la page de lecture après un envoi peut réafficher le
  formulaire avec la même clé (page restaurée du cache du navigateur) ; un nouvel envoi
  renvoie alors la demande existante en 200, sans en créer une seconde, ce qui est conforme
  au contrat (`Idempotency-Key`, même clé → même demande).
- Pour F6 : vérifier l'audio sur Safari (lecture par `Range`, avance et retour, sans
  `content-length` sur la réponse 200, voir l'écart du lot 2) ; seul Chrome a été essayé.
- Vérifications : lint (code 0), `tsc --noEmit` (sans erreur), build ; `npm test` 197 sur
  197. Processus arrêtés (passerelle, relais, `next start`, Chrome sans tête), ports 3000,
  8081, 8082 et 9333 libres. Skills non touchés.

### PR

- `feat/f4-demandes-audio` vers `main` : les demandes et leur suivi (lot 1), le résumé, le
  relais et le lecteur audio, l'échec (lot 2), les corrections de la revue et ce journal.
  Fusionnée : PR #8, `56068c3`.

### Commits

- `daf663e` `web: ajouter les demandes de résumé et d'audio, et leur suivi (F4, lot 1)`
- `fa716ff` `web: afficher le résumé, relayer et lire l'audio, montrer l'échec (F4, lot 2)`
- `8e56b92` `web: appliquer la revue indépendante de F4 (Suspense, relais, contraste,
  journal)`


## Jalon F5 — L'espace enseignant

- Date : 21 décembre 2026, début à 23 h 39
- Durée : environ 1 h 15, sur 2 jours, de 23 h 39 le 21 décembre à 0 h 55 le 22, sans pause
  (estimation ; lots 1 et 2, revue indépendante et ses corrections)
- Pilote : Zakaria Laaniba
- Reviewer : revue indépendante de tout F5 avant la PR (session Claude Code distincte)
- Agent utilisé : Claude Code 2.1.353 (modèle Claude Opus 5.5)
- Branche : feat/f5-espace-enseignant, créée depuis `main` à `56068c3` (fusion de F4, PR #8)
- PR : de `feat/f5-espace-enseignant` vers `main`, ouverte après le commit de la revue ;
  fusionnée (PR #9, `d1e6021`)
- Prompt : `docs/META_PROMPT.md`, puis le prompt F5 de `docs/prompts-jalons.md`, avec nos
  précisions :
  - le professeur d'abord : son prompt, `AGENTS.md`, le skill et les contrats priment sur
    nos précisions et sur la charte ; tout écart est signalé ; une table de conformité à
    chaque point de contrôle et à la fin ;
  - accès refusé : proposer l'interprétation la plus fidèle (rôle lu par `/auth/moi` pour
    l'affichage, 403 de la passerelle comme autorité à l'envoi) et signaler l'écart ;
    aucune liste ni route inventée pour les livres d'un enseignant ;
  - création : champs du contrat seulement (titre, auteur, année facultative, langue,
    résumé facultatif), validation limitée au contrat ; 400, 401 et 403 dans la charte ;
  - import : type et taille vérifiés dans le navigateur et dans la Server Action, avant
    tout appel, 2 Mo comptés comme le contrat et la passerelle ; multipart, champ
    `fichier`, sans `content-type` fixé à la main ; 400, 413, 401 et 403 ;
    `bodySizeLimit: '3mb'` vérifié avant de toucher `next.config.ts` ; un nouvel import
    remplace l'ancien, l'utilisateur en est prévenu ;
  - statut rafraîchi jusqu'à « disponible » avec le mécanisme de F4 ; rappel du format
    près du formulaire, montré comme un exemple ;
  - design : charte prolongée (espace enseignant, champ de fichier, statut d'un livre,
    rappel du format) ; un vrai `<input type="file">` accessible au clavier, le
    glisser-déposer en plus ; statut lisible sans la couleur ;
  - lot 1 (création, accès refusé, page du livre), lot 2 (import, suivi, lien vers la fiche
    publique), revue indépendante, PR ; passerelle simulée isolée (port 8081, sans `.env`),
    compte enseignant par défaut du script et compte étudiant d'essai ; à chaque point de
    contrôle : lint, `tsc`, build, tests, captures en clair et en sombre à 360 et 1 440 px,
    critique de designer, charte et journal, message de commit, arrêt ;
  - rien de F6.
- Plan de l'agent : rendu le 21 décembre, accepté avec ses sept décisions :
  - accès refusé : le rôle lu par `/auth/moi` décide de l'affichage (l'état « Cet espace
    est réservé aux enseignants », en 200) ; la 403 de la passerelle, à l'envoi, donne le
    même message et reste l'autorité. **Écart signalé** : la page ne répond pas 403, car
    `forbidden()` exigerait le drapeau expérimental `authInterrupts` dans `next.config.ts` ;
  - la fiche publique d'un brouillon reste en 404 (EF-07) : la page enseignant montre tous
    les statuts, ce qui règle le point « à revoir en F5 » de F2 ;
  - langue : un champ texte pré-rempli à « fr », code de deux lettres (`estCodeLangue`,
    comme le filtre de F1) ; interprétation du contrat (`"fr", "en"…`), signalée ;
  - année : facultative ; saisie, elle doit être un entier (elle part en nombre), sans
    borne ;
  - suivi : le crochet de F4 extrait et partagé ; actif tant que le livre est en brouillon
    ou que `majLe` n'a pas changé depuis l'import ; arrêt après 60 s, avec un message ;
  - remplacement : un avertissement et le libellé « Remplacer le texte », sans fenêtre de
    confirmation ;
  - statut d'un livre : le tampon de F4 (Brouillon en filet, Disponible en plein pétrole),
    sans orange.
  - Vigilance demandée : le folio « Étape 1 sur 2 » ne doit pas devenir un sur-titre ; il
    est placé comme le folio du lecteur, sur sa ligne de repère, nettement séparé du titre.
  - Fichiers d'autres jalons touchés, signalés : `lib/api/http.ts` (F1, PUT multipart, lot
    2), `components/demandes/suivi-demandes.tsx` (F4, lot 2). `badge-statut.tsx` (F4) n'a
    finalement pas été touché : un composant propre au livre reprend la même classe.

### Lot 1 · la fiche, l'accès refusé et la page du livre (21 et 22 décembre)

- Fait :
  - `lib/api` : `CorpsLivre` ; `creerLivre` (POST, jeton du cookie) ; `lireSession`
    (`/auth/moi` une fois par requête, qui distingue l'absence de cookie, le jeton refusé
    et la panne), dont `utilisateurCourant` dérive désormais, sans second appel ;
  - `lib/enseignant/formulaire-livre.ts` (validation limitée au contrat, erreurs 400, 401,
    403 et panne), `statut.ts` (libellés, date, `?cree=1`), `actions.ts` (Server Action
    `creerFiche`, `redirect()` hors du `try`) ;
  - `components/enseignant/` : repère et folio, formulaire de la fiche (avec le résumé),
    tampon de statut d'un livre, fiche de travail, états (accès refusé, connexion requise,
    panne), garde d'accès, focus au montage ;
  - `app/enseignant/livres/page.tsx`, `app/enseignant/livres/[id]/page.tsx` et son
    `not-found.tsx` ; `globals.css` (`.atelier*`, `.champs-paire`, tampons `brouillon` et
    `disponible`) ; `components/ui/textarea.tsx` ajouté par `npx shadcn add textarea` (un
    fichier, sans paquet npm ; le registre n'a répondu qu'au second essai) ;
  - la section 15 de la charte, et la section 12 mise à jour (le brouillon se voit dans
    l'espace enseignant).
- Autres jalons touchés (signalés) : `lib/api/client.ts` (F3, `utilisateurCourant` dérive
  de `lireSession`, même comportement pour l'en-tête). Aucun service, contrat, script,
  skill, version ni `next.config.ts` touché (`bodySizeLimit: "3mb"` y est déjà) ; aucune
  dépendance ajoutée.
- Vérifications : lint (code 0), `tsc --noEmit` (sans erreur), build (`ƒ /enseignant/livres`,
  `ƒ /enseignant/livres/[id]`) ; `npm test` 213 sur 213 (15 nouveaux dans
  `tests/enseignant.test.mjs`, 1 dans `tests/theme.test.mjs`). Sur le build de production
  (port 3005 : le port 3000 était pris par un processus antérieur à la session, laissé tel
  quel) et la passerelle simulée isolée (8081, sans `.env`), avec le compte enseignant par
  défaut du script et un étudiant d'essai aux identifiants aléatoires jamais affichés,
  37 vérifications sur 37 dans Chrome sans tête, dont :
  - sans cookie : `/enseignant/livres` → 307 vers `/connexion?suivant=%2Fenseignant%2Flivres` ;
  - folio séparé du titre : 40 px à 360 px, 56 px à 1 440 px ;
  - erreurs de champ (titre, auteur, année « vers 1862 », langue « fra ») : focus sur le
    titre, `aria-invalid`, valeurs gardées ; 400 de la passerelle (titre de 201
    caractères) : bloc d'erreur et focus sur son titre ;
  - création : 201, `/enseignant/livres/{id}?cree=1`, focus sur le titre, « Brouillon »,
    « Fiche créée. » ; la passerelle a reçu `langue: "fr"` (saisie « FR »), `annee: 2026`
    et le résumé ; fiche publique du brouillon en 404 ; UUID inconnu et `abc` en 404 ;
  - 401 à l'envoi (cookie refusé) : « Votre session a expiré. » et le lien de connexion ;
    401 à l'ouverture : « Connectez-vous pour ajouter un livre » ;
  - étudiant : « Cet espace est réservé aux enseignants » sur les deux pages, sans
    formulaire ; POST direct à la passerelle avec son jeton → 403 ; formulaire ouvert en
    enseignant puis envoyé avec le jeton étudiant → la 403 de la passerelle donne « Cet
    espace est réservé aux enseignants. », focus sur ce titre ;
  - aucun défilement horizontal à 360 et 1 440 px ; journal du serveur Next.js (38 lignes)
    sans jeton, `Bearer`, mot de passe ni adresse d'essai.
- Captures (16, dans le scratchpad `f5-lot1\`) : création, erreurs de champ, accès refusé
  (étudiant), fiche de travail d'un brouillon ; clair et sombre, 360 et 1 440 px.
- Écart au plan, signalé et accepté au point de contrôle : le plan disait « aucune
  dépendance ». Le champ « Résumé » emploie le composant `Textarea` de shadcn, ajouté par
  `npx shadcn@latest add textarea` : un seul fichier, `components/ui/textarea.tsx`, sans
  paquet npm (`package.json` et `package-lock.json` inchangés). Il est composé, pas réécrit
  (section 7 de la charte).
- Commit : `75f4512` `web: créer la fiche d'un livre et ouvrir l'espace enseignant (F5,
  lot 1)`.
- Reste fragile : la page refusée répond 200 (écart accepté) ; le fuseau des dates est
  supposé (`Africa/Casablanca`) ; aucun moyen de retrouver un livre créé sinon par son
  adresse (le contrat n'a pas de liste des livres d'un enseignant).
- Processus arrêtés à la fin du lot : passerelle simulée (8081), `next start` (3005),
  Chrome sans tête (profil d'essai supprimé) ; identifiants d'essai disparus avec la
  passerelle (en mémoire).

### Lot 2 · l'import du texte, le suivi et le lien public (22 décembre)

- Fait :
  - `lib/api/http.ts` : option `formulaire` (un `FormData`), exclusive de `corps`, méthode
    `PUT` ; sans `content-type` posé à la main, pour que `fetch` écrive la frontière du
    multipart ; `lib/api/validation.ts` : `estImportDe(livreId)` ; `lib/api/client.ts` :
    `importerContenu` (PUT multipart, champ `fichier`, jeton du cookie) ;
  - `lib/enseignant/fichier.ts` (vérification du fichier : `.txt`, `text/plain` ou type
    vide, 2 097 152 octets au plus ; tailles à la française), `formulaire-import.ts`
    (lecture du formulaire, erreurs 400, 401, 403, 413 et panne, état de la publication),
    `actions-import.ts` (Server Action `importerTexte`, qui revérifie le fichier avant tout
    appel) ;
  - `components/rafraichissement-periodique.ts` : le rafraîchissement de F4 extrait en
    crochet (`useRafraichissementPeriodique`), partagé par `/demandes` et la fiche de
    travail ;
  - `components/enseignant/` : `formulaire-import.tsx` (zone de dépôt, vérification au
    choix et à l'envoi, avertissement de remplacement, suivi et avis `role="status"`),
    `rappel-format.tsx`, `section-texte.tsx` ; le lien « Voir la fiche publique » dans la
    fiche de travail ; `globals.css` (`.import`, `.zone-depot`, `.rappel-*`, `.avis-*`) ;
  - la section 15 de la charte complétée (étape du texte, rappel du format, suivi, lien
    public).
- Autres jalons touchés (signalés) : `lib/api/http.ts` (F1, option `formulaire` ; les
  appels JSON sont inchangés et leurs tests passent) ; `components/demandes/suivi-demandes.tsx`
  (F4, son intervalle remplacé par le crochet partagé, même comportement, vérifié dans la
  recette). Aucun service, contrat, script, skill, version ni `next.config.ts` touché ;
  aucune dépendance ajoutée.
- Vérifications : lint (code 0), `tsc --noEmit` (sans erreur), build ; `npm test` 232 sur
  232 (19 nouveaux : fichier, import, publication, PUT multipart, zone de dépôt). Sur le
  build de production (3005) → un relais d'essai hors dépôt (8082, qui peut figer la fiche
  pour simuler un catalogue lent et compte les appels) → la passerelle simulée isolée
  (8081, sans `.env`), compte enseignant par défaut du script et étudiant d'essai aux
  identifiants aléatoires, **53 vérifications sur 53** dans Chrome sans tête, dont :
  - démonstration du professeur : `docs/exemple-livre.txt` (869 octets) importé en
    enseignant → 202, « Texte reçu : 3 chapitres, 127 mots. », « En cours » puis
    « Disponible » sans recharger ; le livre apparaît dans le catalogue (« 3 chapitres ») ;
    sa fiche publique et la passerelle donnent 1. Le départ, 2. La traversée, 3. L'arrivée ;
  - `livre.pdf` : refusé au choix et à l'envoi, focus sur le champ ; 2,5 Mo et 2 097 153
    octets : refusés (« 2,1 Mo ») ; aucun PUT envoyé ; 2 097 152 octets : acceptés de bout
    en bout (202) ;
  - sans JavaScript : la Server Action refuse `livre.pdf` et 2,5 Mo, sans PUT ;
  - texte en Latin-1 et texte de blancs : 400 de la passerelle, « Le texte n’a pas été
    accepté. », focus sur ce titre ; 413 de la passerelle par un PUT direct de 2,5 Mo ;
  - glisser-déposer : le vrai champ est rempli ; Tab mène au champ, contour de 2 px ;
  - suivi : fiche relue toutes les 2 s, arrêt dès la publication, et au bout de 60 s
    (« La publication tarde. ») ; remplacement d'un livre disponible : avertissement,
    « Remplacer le texte », publié quand `majLe` change ;
  - 401 à l'import : « Votre session a expiré. » et « Se connecter » ; 403 (jeton
    étudiant) : « Cet espace est réservé aux enseignants. » ;
  - F4 : une demande de résumé passe encore à « Terminée » sans recharger ;
  - aucun défilement horizontal ; journal du serveur Next.js (217 lignes, 9 PUT) sans
    jeton, `Bearer`, mot de passe ni adresse d'essai.
- Captures (24, dans le scratchpad `f5-lot2\`) : import avec le rappel du format, erreur
  de fichier, publication en cours, livre disponible, catalogue avec le nouveau livre,
  fiche publique ; clair et sombre, 360 et 1 440 px.
- Corrigé après les premières captures : le lien public donné deux fois après une
  publication (celui du colophon s'efface, règle hors couche pour l'emporter sur
  l'utilitaire) ; « 2 Mo » coupé en fin de ligne (espace insécable) ; extraits du rappel
  coupés deux fois (raccourcis) ; « ou déposez-le ici » sur écran tactile (effacé).
- Reste fragile : sans JavaScript, un fichier de plus de 3 Mo dépasse `bodySizeLimit`
  et donne la page d'erreur de Next.js au lieu de notre message (aucun PUT ne part ; avec
  JavaScript, le navigateur l'arrête avant) ; le suivi suppose que le catalogue publie en
  moins de 60 s ; le nombre de mots annoncé est celui de la passerelle (127 pour
  l'exemple) ; **un remplacement n'est reconnu que si `majLe` change** : le contrat ne
  garantit pas que la fiche change à chaque import (un texte identique pourrait la
  laisser telle quelle, et le suivi finirait sur « La publication tarde. ») ; à revoir
  au jalon du catalogue.
- Processus arrêtés à la fin du lot : passerelle simulée (8081), relais d'essai (8082),
  `next start` (3005), Chrome sans tête (profil d'essai supprimé).

### Revue indépendante finale (22 décembre)

- Aucun bloquant ; corrigé :
  - `components/enseignant/formulaire-import.tsx` : l'import est daté **dans le
    navigateur**, quand `etat.envoi` change, et le délai de 60 s s'y mesure ; la Server
    Action ne date plus la réponse (`instant` retiré d'`ImportRecu`) ;
    `etatPublication` reçoit le temps écoulé mesuré par le navigateur. Les horloges du
    serveur et du navigateur ne se mélangent plus. Deux tests : une date de serveur en
    avance ou en retard d'une heure ne change rien ; `actions-import.ts` n'appelle ni
    `Date.now()` ni `new Date()` ;
  - nom accessible du champ de fichier : « Fichier texte Choisir un fichier » (libellé et
    texte du bouton visible, WCAG 2.5.3), par `aria-labelledby` ;
  - avis « Texte reçu… » pendant la publication : « Si vous la rechargez, le livre restera
    affiché en brouillon jusqu'à sa publication. » (pour un remplacement : « l'ancien
    texte restera affiché jusqu'à la publication du nouveau. »).
- L'orange « En cours » pendant la publication est cohérent avec le skill, qui réserve
  `--mise-en-avant` aux badges et aux statuts : il marque un traitement en cours, comme
  dans `/demandes`. Le statut du livre (Brouillon, Disponible) reste sans orange.
- Vérifications : lint (code 0), `tsc --noEmit` (sans erreur), build ; `npm test` 234 sur
  234. Recette du lot 2 rejouée sur ce build : 55 vérifications sur 55, dont le nom
  accessible lu dans l'arbre d'accessibilité de Chrome, la phrase du rechargement, et
  « La publication tarde. » après 60 s mesurées par le navigateur ; journal du serveur
  Next.js (218 lignes) sans jeton, `Bearer`, mot de passe ni adresse d'essai. Processus
  arrêtés (passerelle 8081, relais 8082, `next start` 3005, Chrome sans tête).

### PR

- `feat/f5-espace-enseignant` vers `main` : la fiche et l'accès refusé (lot 1), l'import,
  le suivi et le lien public (lot 2), les corrections de la revue et ce journal.
  Fusionnée : PR #9, `d1e6021`.

### Commits

- `75f4512` `web: créer la fiche d'un livre et ouvrir l'espace enseignant (F5, lot 1)`
- `5ee9d35` `web: importer le texte d'un livre et suivre sa publication (F5, lot 2)`
- `66e9f1d` `web: appliquer la revue indépendante de F5 (horloge, nom accessible, avis,
  journal)`


## Jalon F6 — La qualité de l'interface

- Date : 22 décembre 2026, début à 8 h 38
- Durée : environ 1 h 45 de travail, de 8 h 38 au commit de la revue (12 h 16, soit
  3 h 38), moins quatre pauses visibles dans la session (lecture du plan, reprise après
  une erreur, relecture du lot 1, revue indépendante : environ 1 h 55)
- Pilote : Zakaria Laaniba
- Reviewer : revue indépendante de tout F6 avant la PR (session Claude Code distincte)
- Agent utilisé : Claude Code 2.1.353 (modèle Claude Opus 5.5)
- Branche : feat/f6-qualite-interface, créée depuis `main` à `d1e6021` (fusion de F5, PR #9)
- PR : de `feat/f6-qualite-interface` vers `main`, ouverte après le commit de la revue ;
  fusionnée (PR #10, `b8af801`)
- Prompt : `docs/META_PROMPT.md`, puis le prompt F6 de `docs/prompts-jalons.md`, avec nos
  précisions :
  - le professeur d'abord : son prompt, `AGENTS.md`, le skill et les contrats priment sur
    nos précisions et sur la charte ; tout écart est signalé ; une table de conformité à
    chaque point de contrôle et à la fin (prompt F6, sa vérification, « Définition de
    terminé ») ;
  - inventaire de chaque page et de ses quatre états, de son titre de document et de ce
    qui manque ; `/medias/[id]` à part ;
  - `loading.tsx` sur chaque page, comme l'exige le prompt ; étudier d'abord, dans la
    documentation livrée de Next.js 16, si une vérification « introuvable » faite dans un
    `layout.tsx` du segment garde les vrais 404 ; sinon appliquer le professeur et noter
    l'écart ;
  - `error.tsx` par segment là où c'est utile : le message de la charte, « Réessayer » et
    la référence, jamais de pile d'appels ;
  - les points renvoyés à F6 par le journal et la charte, traités ou justifiés ; une liste
    de tests manuels (NVDA, Safari) pour le pilote, sans prétendre les avoir faits ;
  - squelettes de la forme exacte du contenu ; page introuvable et erreurs dans la
    grammaire de la charte ; points ouverts de la charte fermés ou justifiés ;
  - lot 1 (quatre états et titres), lot 2 (accessibilité, 360 à 1 440 px, passerelle
    arrêtée), revue finale de `apps/web`, revue indépendante, PR ; passerelle simulée
    isolée (port 8081, sans `.env`) ; à chaque point de contrôle : table de conformité,
    lint, `tsc`, build, tests, captures du build de production en clair et en sombre à 360
    et 1 440 px (`f6-lot1\`, puis `f6-lot2\`), critique, problèmes trouvés et corrigés,
    charte et journal, message de commit, arrêt ; processus arrêtés à la fin de chaque lot ;
  - rien de nouveau en fonctionnalités ; aucune modification des contrats, de la passerelle
    simulée, de `compose.yaml`, des skills ni des versions ; aucune dépendance sans accord.
- Plan de l'agent : rendu le 22 décembre, accepté avec ses huit décisions :
  - D1 : vrais 404 gardés par des `layout.tsx` de vérification (livre, puis numéro du
    chapitre, puis accès et existence dans l'espace enseignant), au-dessus des
    `loading.tsx`, placés dans des groupes de routes pour ne jamais envelopper un layout de
    vérification ; pages introuvables déplacées au segment parent. **Garde-fou
    obligatoire** : une matrice `curl -I` sur le build de production ouvre le lot 1 ; si un
    seul cas « introuvable » répond 200, le professeur s'applique (`loading.tsx` simple) et
    l'écart est noté ;
  - D2 : redirection canonique du catalogue déplacée dans `proxy.ts` (307 gardé) ;
    redirection d'un utilisateur déjà connecté sur `/connexion` et `/inscription`
    diffusée sous le `loading.tsx` (écart noté) ;
  - D3 : un composant `ErreurImprevue` partagé par les `error.tsx` (racine, livre,
    demandes, enseignant) et un `global-error.tsx` ; la référence est le `digest` ;
  - D4 : `Toaster`, `sonner` et `next-themes` gardés (le skill les installe), signalés
    dans la revue ; le paquet `cn` n'est pas touché, seulement signalé dans la revue finale ;
  - D5 : guillemets droits des textes anglais redressés à l'affichage ;
  - D6 : décision de l'en-tête extraite dans un module pur, testé ;
  - D7 : titre « Catalogue », et « « phare » · Catalogue » pendant une recherche ;
  - D8 : balisage d'`aria-current` et des annonces gardé ; écoute NVDA par le pilote.

### Lot 1 · les quatre états de chaque page et leurs titres (22 décembre)

- Fait :
  - garde-fou de D1 d'abord : la matrice `curl -I` sur le build de production a rendu 404
    (et `noindex`) pour chaque cas « introuvable » ; le professeur n'a pas eu à
    s'appliquer en repli ;
  - `layout.tsx` de vérification : `livres/[id]` (identifiant, livre, brouillon),
    `livres/[id]/lire/[numero]` (numéro, présence dans la table),
    `enseignant/livres/[id]` (accès, puis livre) ; groupes de routes `(catalogue)`,
    `(fiche)`, `(ajout)` ; pages introuvables déplacées au segment parent ; les pages
    gardent leurs gardes (rendues en parallèle de leurs layouts) ;
  - `loading.tsx` sur les huit pages, chacun avec un squelette de la forme exacte :
    `components/squelette.tsx` (pièces communes, `VOILE` centralisé), squelettes du
    catalogue (critères), de la fiche, du lecteur (place des boutons de demande comprise,
    aussi en repli du `Suspense`), des pages de session, de l'ajout et de la fiche de
    travail (champ de fichier dans son état initial) ;
  - erreurs : `components/erreur-imprevue.tsx` ; `error.tsx` à la racine, sous le livre,
    `/demandes` et l'espace enseignant ; `app/global-error.tsx` (polices extraites dans
    `app/polices.ts`) ; `app/not-found.tsx` dans la grammaire de la section 7 ;
  - titres : « Catalogue » et « « phare » · Catalogue » (`titreCatalogue`) ; « Livre
    introuvable », « Chapitre introuvable », « Page introuvable » ; titres des erreurs ;
  - redirection canonique du catalogue déplacée dans `proxy.ts` (`redirectionCatalogue`,
    307 gardé, la page garde la sienne en filet) ;
  - tests : `parametresDe`, `redirectionCatalogue`, `titreCatalogue` ;
    `tests/structure.test.mjs` (un `loading.tsx` et un `error.tsx` pour chaque page, aucun
    `loading.tsx` au-dessus d'un layout qui appelle `notFound()`, vérifié en le faisant
    échouer) ; 241 tests verts ;
  - charte : sections 7, 11, 12 et 15 retouchées, section 16 nouvelle.
- Autres jalons touchés (signalés) : `proxy.ts` et `page-session.tsx` (F3, `phrase` devient
  un `ReactNode`), `lib/catalogue/parametres.ts` (F1), `app/layout.tsx` (polices), la fiche
  et le lecteur (F2), `demandes-chapitre.tsx` (F4, `SqueletteDemandes`), les pages et
  composants de l'espace enseignant (F5), les quatre fichiers qui définissaient `VOILE`.
- Vérifié (build de production, passerelle simulée isolée sur 8081, relais lent sur 8082,
  sessions d'essai aux identifiants aléatoires, jamais affichés) :
  - matrice : 404 pour `/livres/{inconnu}`, `abc`, `{brouillon}`, `lire/99`, `0`, `01`,
    `abc`, un chapitre d'un livre inconnu, mal formé ou brouillon, l'espace enseignant
    `{inconnu}` et `abc`, `/page-inexistante` ; 307 pour les adresses non canoniques du
    catalogue et les pages protégées sans session ; 200 et l'état « réservé aux
    enseignants » pour un étudiant ;
  - dans Chrome : chaque page introuvable affiche son `h1` et son titre ; chaque
    `error.tsx` (provoqué par une sonde temporaire, retirée) affiche son titre, la
    référence et « Réessayer », sans message ni pile, focus sur le titre ;
  - décalage des squelettes (8 pages, 360 et 1 440 px, clair et sombre) : 0 px sur tout ce
    qui précède la donnée ; décalage cumulé nul sauf lecteur (0,005) et `/demandes`
    (0,021, longueur de la liste) ;
  - 100 captures en clair et en sombre à 360 et 1 440 px (`f6-lot1\`).
- Problèmes trouvés et corrigés :
  - pages sans gardes : rendues en parallèle de leurs layouts, elles appelaient la
    passerelle avec `abc` → gardes rétablies ;
  - colophon en squelette de 3 px trop haut par rangée (capitales à 16 px d'interligne) ;
    titre de livre d'une ligne là où le vrai en prend deux (360 px) ; libellé et compte
    du catalogue à 15 et 20 px au lieu de 24 ; boutons de demande absents du squelette du
    lecteur (texte décalé de 124 px) ; zone de dépôt approximée (56 px de trop) → tous
    alignés sur la mesure ;
  - titre de l'erreur de `/demandes` écrasé par les metadata diffusées après le montage →
    titre imposé tant que l'état est affiché ;
  - titre de `global-error` redondant (« MOZART Lecture n’a pas pu s’afficher · MOZART
    Lecture ») → « Le site n’a pas pu s’afficher » ;
  - chemin du test de structure faux sous Windows → `fileURLToPath`.
- Écarts : redirection d'un utilisateur connecté sur `/connexion` et `/inscription`
  diffusée (200 puis navigation, D2) ; un étudiant sur l'espace enseignant voit un instant
  le squelette du formulaire avant le refus ; un `loading.tsx` ne se voit qu'à la
  navigation dans l'application, le premier chargement attendant les layouts.
- Constat préexistant (aussi sur `main`) : une 404 de `notFound()` arrive en coquille vide
  (`__next_error__`), rendue par le client ; titre d'abord « MOZART Lecture ».
- Reste fragile : un étudiant sur `/enseignant/livres` a le titre « Ajouter un livre » sous
  l'état de refus (préexistant, lot 2) ; la mesure des squelettes suppose les données de
  la passerelle simulée.
- Processus : passerelle simulée, relais, sessions d'essai et `next start` arrêtés ;
  worktree de comparaison de `main` retiré.

### Lot 2 · accessibilité, largeurs, points renvoyés, passerelle arrêtée, revue (22 décembre)

- Fait :
  - P2 (D5) : `guillemetsAnglais()` dans `lib/typographie.ts`, appliqué par
    `composerSelonLangue` aux textes anglais ; un guillemet ambigu reste droit ; 3 tests ;
  - P5 (D6) : `lib/navigation.ts` (lien courant, section du menu, entrées selon le rôle),
    employé par `lien-navigation.tsx`, `en-tete.tsx` et `menu-utilisateur.tsx` ; 5 tests ;
  - P8 : tampon du colophon calé sur le haut de sa ligne (`globals.css`), mesuré avant
    (0,7 px plus bas, rangée de 24,7 px) et après (boîte de la ligne exacte, 360 et
    1 440 px) ;
  - titre accordé à l'état : `titreRefusEnseignant()` (« Espace réservé aux enseignants »,
    « Connexion requise », « Espace enseignant indisponible ») pour l'ajout et la fiche de
    travail ; « Fiche indisponible » et « Chapitre indisponible » en panne ;
  - accès à l'ajout jugé dans `enseignant/livres/(ajout)/layout.tsx`, au-dessus du
    `loading.tsx` : un étudiant ne voit plus le squelette du formulaire (par construction,
    la page ne rend plus d'état de refus) ;
  - marque de l'en-tête : cible de 46 px de haut (22 px avant) ;
  - `referenceErreur` n'est plus exporté (seul son fichier l'emploie) ;
  - charte : sections 10, 11 et 16 (accessibilité, largeurs, typographie, panne, limite
    de la 404).
- Page introuvable rendue côté serveur : impossible avec `notFound()` avant le streaming.
  La documentation livrée n'en dit rien ; le code de Next.js 16 rend toujours une coquille
  `__next_error__` remplie par le client (`getErrorRSCPayload`). Limite notée ; la
  réécriture par `proxy.ts` (un appel de plus à la passerelle par page) n'est pas retenue.
- Vérifié (build de production, passerelle simulée isolée sur 8081) :
  - contrastes calculés dans le DOM, 16 pages en clair et en sombre : plus faible 5,28:1 ;
    identifiants uniques, labels, noms accessibles, un `h1`, niveaux de titres : aucun
    problème ; clavier : « Aller au contenu » en premier, focus visible à chaque arrêt ;
    menu au clavier (Entrée, flèches, Échap, focus rendu) ;
  - largeurs 320, 360, 768, 1 024 et 1 440 px : aucun défilement horizontal, aucune cible
    sous 24 px ; captures en clair et en sombre à 320 et 1 440 px (`f6-lot2\`) ;
  - passerelle arrêtée : chaque page affiche son état, la référence et « Réessayer »,
    l'en-tête en visiteur, sans pile ni page blanche ; envoi de connexion et d'inscription :
    « Le service est injoignable », focus sur le titre ; `/medias/{id}` : 502 ;
  - matrice `curl -I` : inchangée (vrais 404, 307), titres de refus corrects ;
  - lint, `tsc`, `tsc --noUnusedLocals --noUnusedParameters`, build, 249 tests verts.
- Revue finale de `apps/web` :
  - écarts : la page refusée répond 200, pas 403 (F5, `forbidden()` expérimental) ;
    `GET /api/v1/requetes/{id}` jamais appelé (le suivi relit la liste : voulu) ; pas de
    redirection vers `/connexion` sur un 401 en page, mais un état « Connectez-vous » avec
    le lien (F2 et F4) ; redirection diffusée des pages de session (D2) ;
  - code mort : aucun fichier jamais importé hors `components/ui/card.tsx` (installé en F0,
    jamais employé) ; `Toaster`, `sonner` et `next-themes` montés sans aucun `toast()` (D4,
    le skill les installe) ;
  - paquet `cn` (signalé, non touché) : `cn` 0.5.2, MIT, dépôt `shadcn-ui/cn`, « drop-in
    replacement for clsx + tailwind-merge », sans dépendance ; fusion vérifiée
    (`cn('px-2 py-1','px-4')` → `py-1 px-4`) ; `lib/utils` le réexporte, comme le skill le
    demande (`cn()` de `lib/utils`) ;
  - secrets : aucun dans le dépôt (seul `.env.exemple`, aux valeurs « a-changer ») ; les
    mots de passe des tests sont des valeurs d'essai ;
  - appels du navigateur : ni `GATEWAY_URL`, ni `/api/v1/`, ni `Bearer`, ni le nom du
    cookie dans `.next/static` ; un parcours complet (demande de résumé comprise) ne
    contacte que `localhost:3000`.
- Problèmes trouvés et corrigés : titre « Ajouter un livre » sur un refus, squelette du
  formulaire vu par un étudiant, titres « Fiche du livre » et « Lecture » en panne,
  tampon décalé (P8), cible de la marque à 22 px, export inutile.
- Tests manuels (NVDA : menu, annonces de statut, résultats, champ de fichier, focus après
  erreur ; Safari : audio, lettrine, zoom iOS ; césure ; fondu entre chapitres ; zoom à
  200 % et contraste élevé de Windows ; page introuvable sans JavaScript) : confiés au
  pilote, non vérifiés à ce jour.
- Processus : passerelle simulée, sessions d'essai et `next start` arrêtés.

### Revue indépendante finale (22 décembre)

- Aucun bloquant ; corrigé (commit `f149936`, puis la charte et ce journal) :
  - `TexteVoile` porte lui-même `aria-hidden="true"` ; `SqueletteCriteres` est caché aux
    lecteurs d'écran (la zone de chargement annonce le chargement) ;
  - commentaires périmés de `app/livres/not-found.tsx` et
    `app/livres/[id]/lire/not-found.tsx` ; commentaire de `lire/[numero]/layout.tsx` sur
    l'appel du texte en trop, gardé volontairement (il gagne un appel à la page normale) ;
  - `ErreurImprevue` : sans `digest`, la phrase ne demande plus de signaler l'erreur ; la
    prop de `Reference` devient `reference` (elle porte un `x-request-id` ou un `digest`),
    et `consigne={false}` retire la phrase répétée ;
  - `tests/structure.test.mjs` : la liste attendue des `error.tsx` (racine, livre,
    demandes, enseignant) ;
  - charte, section 16 : la raison réelle de l'écart D2 (un 307 sur la seule présence du
    cookie renverrait hors de `/connexion` un utilisateur au cookie expiré) et le
    `MutationObserver` du titre des erreurs.
- Vérifications : lint, `tsc --noEmit`, build, `npm test` (250 sur 250).
- Tests manuels : confiés au pilote, non vérifiés à ce jour.

### PR

- `feat/f6-qualite-interface` vers `main` : les quatre états et les titres (lot 1),
  l'accessibilité, les largeurs et la passerelle arrêtée (lot 2), les corrections de la
  revue, la charte et ce journal. Fusionnée : PR #10, `b8af801`.

### Commits

- `8996354` `web: donner à chaque page ses quatre états et son titre (F6, lot 1)`
- `0ec7180` `web: accessibilité, largeurs et passerelle arrêtée (F6, lot 2)`
- `f149936` `web: appliquer la revue indépendante de F6 (lecteurs d'écran, erreurs, tests,
  journal)`
- `22dbba0` `web: finaliser la revue indépendante de F6 (référence, test des error.tsx,
  charte, journal)`


## Bilan de l'interface (F0 à F6)

- Date : 22 décembre 2026
- Pilote : Zakaria Laaniba
- Agent utilisé : Claude Code 2.1.353 (modèle Claude Opus 5.5), en deux sessions : un
  diagnostic en lecture seule, puis la mise à jour de ce journal
- Branche : docs/journal-bilan-interface, créée depuis `main` à `b8af801` (fusion de F6,
  PR #10)

### Verdict

L'interface est conforme aux consignes du professeur : chaque point des prompts F0 à F6
est fait et vérifié, et le kit est intact. Le diagnostic n'a trouvé aucun point bloquant ;
il a seulement relevé des oublis dans ce journal, corrigés dans cette entrée.

- Vérifications sur `main` à `b8af801` (`apps/web`) : `npm run lint` (code 0),
  `npx tsc --noEmit` (code 0), `npm run build` (réussi), `npm test` (250 sur 250).
- Build de production et passerelle simulée isolée (port 8081, sans `.env`) : « phare »,
  aucun résultat, filtre « en », pagination de 12 (16 livres : 12 puis 4), fiche, vrais
  404, pages protégées en 307, inscription, erreur 401 de connexion, lecture, déconnexion,
  résumé jusqu'à « Terminée », un double clic sur l'audio qui ne crée qu'une demande (deux
  POST pour deux demandes), audio lu en 206, import de `docs/exemple-livre.txt` (trois
  chapitres, « Disponible », visible au catalogue), largeur de 360 px sans défilement
  horizontal, passerelle arrêtée sans page blanche ni pile d'appels.
- Sécurité : aucun appel à la passerelle ni aucun jeton dans le bundle du navigateur ou ses
  requêtes ; aucun jeton dans le HTML ni dans le journal du serveur ; aucun secret suivi par
  Git ; `x-request-id` propagé de web à la passerelle.
- Inchangés depuis le premier commit du kit (`74e3005`) : contrats, `scripts/`,
  `compose.yaml`, `infra/`, skills, `.mcp.json`, `.env.exemple`. Dans `apps/web`, seul
  `"type": "module"` a changé dans `package.json` depuis F0 (voir F1) ; le lockfile n'a pas
  changé.
- `scripts/recette.mjs` (26 sur 26 sur la passerelle simulée) ne teste que l'API de la
  passerelle, aucune page de l'interface ; il attend les vrais services (B1 à B8).

### Écarts connus (justifiés dans les entrées des jalons)

- `/medias/[id]` : Next.js 16.5 retire `content-length` de la réponse (F4, lot 2).
- La page d'accès refusé de l'espace enseignant répond 200, pas 403 (F5).
- Une 401 en page affiche « Connectez-vous » et un lien, sans redirection (F2, F4).
- La redirection d'un utilisateur connecté sur `/connexion` et `/inscription` est diffusée
  (F6, D2) ; la page 404 de `notFound()` est une coquille rendue par le client (F6).
- Une page du catalogue hors bornes est redirigée par une balise meta refresh (F1).
- Paquet `cn` à la place de `clsx` et `tailwind-merge` (F6, D4) ; `components/ui/card.tsx`
  jamais employé (F6).
- Tests manuels (NVDA, Safari, zoom à 200 %) : toujours non faits (F6).

### Points à surveiller pour les services

- B3 (catalogue) : le suivi d'un import ne reconnaît un remplacement que si `majLe` change
  (F5, lot 2). Le catalogue doit mettre à jour `majLe` à chaque `contenu.importe`.
- B6 (traitement) : `/demandes` se rafraîchit toutes les 2 s. Avec 1,5 s de traitement, le
  diagnostic n'a pas vu « En cours ». Régler `DELAI_TRAITEMENT_MS` pour que chaque statut
  dure assez longtemps, et vérifier EF-05 dans l'interface.
- B7 (conteneurs) : ajouter `output: 'standalone'` à `next.config.ts` pour l'image de web ;
  rejouer le relais audio (`Range`, 206, `content-length`) derrière la vraie passerelle.
- Le prompt B2 cite un skill `passerelle-mozart` absent du kit : à demander au professeur
  avant B2.

### Commit

- `docs: compléter le journal et dresser le bilan de l'interface (F0 à F6)`

### Jalon B0 · L'infrastructure

- Date et durée : 23 décembre, …
- Qui pilotait : Abdessamad.
- Prompt : aucun, jalon fait à la main. Claude a servi de guide pour les commandes.
- Ce qui a été fait : création du `.env` local (non versionné), démarrage de PostgreSQL, MongoDB et Kafka avec Docker Compose.
- Problèmes rencontrés et corrections : …
- Vérifications lancées et résultat : les trois services sont `healthy` ; `kafka-init` terminé avec le code 0 ; bases `auth`, `catalogue` et `requetes` créées ; accès de `auth` à la base `catalogue` refusé ; connexion MongoDB à `contenu` réussie ; topics avec 3, 6 et 3 partitions.
- Ce qui reste fragile : Kafka n'a pas de volume, donc `docker compose down` efface ses messages.
- Commit : `docs: journal du jalon B0`.

- Problèmes rencontrés et corrections : la connexion MongoDB de `contenu` était refusée (`Authentication failed`), alors que le conteneur était `healthy`. Volume MongoDB supprimé puis recréé ; la connexion réussit. Cause exacte non confirmée.

### Jalon B1 · Le service auth

- Date et durée : 23 décembre, environ 1 h 30 (estimation d'après l'historique Git).
- Qui pilotait : Abdessamad.
- Agent : Claude Code 2.1.353 (modèle Claude Opus 5.6). Branche : `feat/b1-auth`.
- Prompt : celui de `docs/prompts-jalons.md`, avec un plan en cinq étapes, un arrêt et une
  relecture après chacune.
- Plan de l'agent : accepté, avec ces choix : mot de passe de 8 à 128 caractères, nom de 100
  au plus, adresse de 254 au plus ; `Dockerfile` reporté à B7.
- Ce que l'agent a fait : `apps/auth` (NestJS 12.6) : configuration validée au démarrage,
  journaux JSON avec `x-request-id`, erreurs Problem Details, santé ; tables `utilisateurs`
  et `cles_jwt` ; inscription, connexion, `moi`, compte enseignant ; jetons RS256 et JWKS.
- Problèmes rencontrés et corrections :
  - Node.js 22 était encore actif au lieu de 26 : Node.js 26.15.1 installé avant de coder ;
  - le modèle de NestJS ajoutait `@nestjs/observe`, un paquet de télémétrie vers un service
    externe : retiré avant l'installation ;
  - le skill applique les migrations au démarrage « en développement », mais rien d'autre ne
    les lance dans Docker : elles s'appliquent à chaque démarrage, sans être rejouées ;
  - TypeORM installe par défaut l'extension `uuid-ossp` : désactivé, car PostgreSQL 18
    fournit déjà `gen_random_uuid()` ;
  - pendant la vérification finale, un service mal arrêté a reçu un essai de l'agent : un
    compte `ada@essai.local` a été créé dans la vraie base. Essai refait sur une base
    temporaire, avec un contrôle de la base utilisée ; compte supprimé après accord
    d'Abdessamad, les autres comptes vérifiés inchangés.
- Vérifications lancées et résultat : lint, build et 56 tests sur 56 ; avec curl sur le port
  3101 : inscription 201, 400 et 409, connexion 200, 400 et 401, `moi` 200 et 401, JWKS sans
  champ privé ; `/sante/pret` : 200, puis 503 avec PostgreSQL arrêté, puis 200 ; jeton modifié
  refusé ; 15 paires d'inscriptions simultanées : toujours 201 et 409 ; même clé et un seul
  compte enseignant après un redémarrage.
- Ce qui reste fragile :
  - la clé privée est stockée non chiffrée dans la base `auth` ;
  - deux instances lancées ensemble sur une base vide peuvent se gêner pendant les
    migrations : l'une écrit une erreur, attend 3 s, puis démarre. Une seule clé est créée ;
  - qui atteint directement le port 3101 peut falsifier `x-utilisateur-id` : la passerelle
    (B2) devra être le seul accès ;
  - changer `ENSEIGNANT_MOT_DE_PASSE` ne change pas le mot de passe d'un compte existant ;
  - image Docker non faite : à vérifier en B7, `argon2` compris.
- Commits :
  - `6e64162` `auth: créer la base du service (configuration, journaux, erreurs, santé)`
  - `a03988c` `auth: créer les tables utilisateurs et cles_jwt par des migrations`
  - `f9bff87` `auth: ajouter l'inscription, moi et le compte enseignant`
  - `c502ea7` `auth: ajouter la connexion, la clé de signature et le JWKS`
  - `583a778` `auth: compléter les tests et le README`
- Correction du 24 décembre, après B3 (branche `claude/eager-noyce-596d23`), par Claude Code :
  - base arrêtée ou figée, les routes répondent 503 au lieu de 500 ; chaque requête SQL est
    limitée à 4 s (4,5 s si la base est figée) ; base absente au démarrage, le service cite les
    adresses qui ne répondent pas, au lieu d'un message vide ;
  - la limite de 4,5 s apportait le défaut trouvé dans catalogue : la connexion revenait dans la
    réserve avec sa transaction ouverte. Essai avec un vrai PostgreSQL figé pendant une
    inscription, puis 5 comptes créés. Sans correction : aucun compte annoncé n'était perdu,
    mais, base figée pendant l'INSERT, la première création donnait 500 (4 comptes sur 5), et
    `moi`, la connexion et la clé publique donnaient 500 tant qu'aucune inscription n'avait
    lieu. Avec `ClientBorne`, recopié de catalogue : 5 comptes sur 5, aucune erreur ;
  - une inscription, base figée, répond en 4,7 s au lieu de 9,3 s : la passerelle coupe à 10 s ;
  - 400, 401 et 409 inchangés ; lint, build et 97 tests sur 97 ;
  - reste fragile : si la base se fige pendant le COMMIT, une inscription peut répondre 503 et
    créer quand même le compte ; recommencer donne alors 409 (non essayé). Base figée, auth
    répond en 4,5 s pour la clé publique, plus que les 3 s de la passerelle : 504 attendu.

### Jalon B2 · La passerelle

- Date et durée : 23 décembre, 3 heures
- Qui pilotait : Abdessamad.
- Agent : Claude Code 2.1.353 (modèle Claude Opus 5.6). Branche : `feat/b2-passerelle`.
- Prompt : celui de `docs/prompts-jalons.md`, avec un plan en cinq étapes, un arrêt et une
  relecture après chacune.
- Plan de l'agent : accepté, avec ces choix : clé publique d'auth gardée 10 minutes en cache ;
  une seule limite pour toutes les routes, par adresse IP, vérifiée avant le jeton ; `/sante`
  non limité ; délai de 10 s qui repart quand un envoi avance et cesse dès que la réponse
  commence.
- Ce que l'agent a fait : `apps/gateway` (NestJS 12.6) : configuration, journaux JSON,
  erreurs Problem Details, santé ; relais en flux des 14 routes du contrat, 404 pour le reste ;
  vérification des jetons RS256 avec jose ; identité transmise par `x-utilisateur-id` et
  `x-utilisateur-role`, jamais le jeton ; réponses 429, 502 et 504.
- Problèmes rencontrés et corrections :
  - le prompt demande le skill `passerelle-mozart`, absent du dépôt : l'agent a suivi le
    contrat, le PRD et le skill `nestjs-service-mozart`, sans inventer ce guide ;
  - une adresse mal encodée (`%E0%A4%A`) donnait 400 : elle donne maintenant 404 ;
  - `Connection: close`, envoyé par un client, passait jusqu'au service et causait de faux
    502 : les deux connexions sont maintenant indépendantes ;
  - un test passait sans rien prouver (client parti pendant la lecture de la clé), découvert
    en retirant la protection qu'il devait couvrir : test corrigé ;
  - auth ne tournait pas au début des essais réels : relancé par Abdessamad.
- Vérifications lancées et résultat : lint, build et 198 tests sur 198, avec de faux services
  seulement. Avec le vrai auth, par le port 8080 : inscription 201, connexion 200, `moi` 200,
  401 avec un jeton falsifié ou absent, fausse identité ignorée, 404 sur `/internal` et
  `/.well-known`, 502 sur `/api/v1/livres` (normal avant B3), `x-request-id` dans chaque
  réponse de ces essais (exceptions ci-dessous). Compte `b2-essai@essai.local` créé puis
  supprimé avec l'accord d'Abdessamad ; les 2 autres comptes vérifiés inchangés.
- Relecture indépendante, le 24 décembre, par un agent qui n'avait pas écrit le code, sur une
  copie de la branche, avec de faux services et une clé de test : rien de bloquant ni
  d'important, 5 points mineurs ; la PR peut être ouverte. Lint, build et 198 tests passent ;
  sur 31 modifications qui affaiblissent le code, 30 font échouer au moins un test. Les
  essais avec le vrai auth n'ont pas été refaits.
- Ce qui reste fragile :
  - les demandes qui passent par l'interface web ont toutes la même adresse IP : ses
    utilisateurs partagent les 300 demandes par minute ;
  - `scripts/charge.mjs` interroge chaque demande toutes les secondes : avec 30 demandes, il
    dépassera la limite en une dizaine de secondes si elles ne sont pas finies. Pour B8,
    augmenter `LIMITE_REQUETES_PAR_MINUTE` pendant l'essai ;
  - si auth s'arrête, les jetons restent vérifiés 10 minutes au plus, puis les routes
    réservées donnent 502 ou 504. Une nouvelle clé d'auth peut être refusée 30 s au plus ;
  - les réponses relayées ont des en-têtes `X-RateLimit-Limit`, `X-RateLimit-Remaining` et
    `X-RateLimit-Reset`, absents du contrat ;
  - l'interface web abandonne après 5 s : elle ne voit pas le 504 d'un service, envoyé
    après 10 s ;
  - le compteur est en mémoire : il repart de zéro au redémarrage, et deux passerelles
    auraient chacune le leur ;
  - si un service se tait au milieu d'une réponse sans couper, la passerelle attend ;
  - avec `Connection: close`, un client peut perdre la réponse 413 d'un envoi trop gros ;
  - `x-request-id` manque quand Node.js répond lui-même, avant le code de la passerelle : 400
    (requête mal formée), 417 (`Expect` inconnu), 431 (en-têtes trop gros). Ces réponses ne
    sont pas non plus au format Problem Details ;
  - image Docker non faite : à vérifier en B7.
- Corrections reportées, relevées par la relecture :
  - `/sante` tolère la casse et la barre finale : `/SANTE/vivant` et `/sante/vivant/` donnent
    200 au lieu de 404 ;
  - `/sante/pret` appelle auth à chaque demande, sans limite de débit ;
  - aucun test ne prouve qu'un jeton RS384 ou PS256 est refusé ; il l'est bien (401), vérifié
    pendant la relecture ;
  - quatre paquets NestJS sont en `~12.6.3`, pas en version exacte, comme dans auth ;
    `package-lock.json` fixe 12.6.3.
- Commits :
  - `a611f85` `gateway: créer la base de la passerelle (configuration, journaux, erreurs, santé)`
  - `ec27876` `gateway: relayer en flux les 14 routes du contrat`
  - `8144358` `gateway: vérifier les jetons et transmettre l'identité aux services`
  - `0647a64` `gateway: limiter le débit et répondre aux pannes des services`

### Jalon B3 · Le service catalogue

- Date et durée : 24 décembre, 3h (à compléter)
- Qui pilotait : Abdessamad.
- Agent : Claude Code 2.1.353 (modèle Claude Opus 5.6). Branche : `feat/b3-catalogue`.
- Prompt : celui de `docs/prompts-jalons.md`, avec un plan en six étapes, un arrêt et une
  relecture après chacune.
- Plan de l'agent : accepté, avec ces choix : index de recherche avec `fastupdate = off` ;
  NestJS en 12.6.3 exact ; titre et auteur de 200 caractères au plus, résumé de 2 000 ;
  paramètre inconnu refusé (400) ; arrêt du service seulement sur une erreur définitive de
  KafkaJS ; `Dockerfile` reporté à B7.
- Ce que l'agent a fait : `apps/catalogue` (NestJS 12.6) : configuration, journaux JSON,
  erreurs Problem Details, santé ; table `livres` créée par une migration, tri français et
  index de recherche ; liste, fiche et création ; consommateur de `mozart.contenu.importe`,
  qui valide l'offset après le traitement.
- Problèmes rencontrés et corrections :
  - l'index de recherche était ignoré juste après l'ajout de nombreux livres : PostgreSQL
    garde les ajouts récents dans une liste à part. Corrigé par `fastupdate = off` ;
  - une adresse mal encodée (`/livres/%E0`) donnait 400 : elle donne maintenant 404 ;
  - sans signe de vie pendant 30 s, Kafka exclut le consommateur, et KafkaJS peut croire
    l'erreur définitive : un signe de vie part maintenant avant chaque essai ;
  - pendant l'étape 6, l'infrastructure a été arrêtée, cause non établie : relancée par
    Abdessamad, données intactes ;
  - cette panne a montré un message d'erreur vide quand la base est absente et que son adresse
    est `localhost` : le service cite maintenant les adresses qui ne répondent pas ;
  - le mot de passe du compte étudiant `essai@mozart.local` était oublié : essai fait avec un
    compte temporaire, supprimé ensuite.
- Vérifications lancées et résultat :
  - lint, build et 164 tests sur 164, sans Docker ;
  - sur des conteneurs jetables : `EXPLAIN` montre l'index utilisé sur 5 000 livres ; même
    événement reçu deux fois sans effet ; mauvais messages ignorés, le suivant traité ;
    PostgreSQL arrêté 71 s, puis message traité ; Kafka arrêté 91 s puis figé 66 s : liste et
    fiche toujours à 200, reprise sans redémarrage ;
  - sur la vraie infrastructure, par le port 8080 : 401 sans jeton, et avec de faux en-têtes
    d'identité ; 403 pour un étudiant, même avec un faux rôle ; 201 pour l'enseignant ; après
    un `contenu.importe` publié à la main, livre disponible et présent dans la liste ;
  - même `x-request-id` dans les journaux de la passerelle et du catalogue ;
  - livres et compte d'essai supprimés avec l'accord d'Abdessamad.
- Relecture indépendante : par Claude Code, dans une autre session, sur une copie et des
  conteneurs jetables. Rien de bloquant ; quatre points importants, corrigés à la demande
  d'Abdessamad :
  - base arrêtée ou figée, les routes répondaient 500 ou restaient sans réponse : elles
    répondent 503, ajouté au contrat ;
  - un message bloqué par un verrou finissait par occuper les 10 connexions à la base, et la
    liste ne répondait plus : chaque requête SQL est limitée à 4 s (4,5 s si la base est
    figée) ;
  - un ancien événement, reçu de nouveau après un autre, était appliqué : une deuxième
    migration crée la table `evenements_traites`, qui retient tous les événements appliqués ;
  - 14 affaiblissements du code sur 32 n'étaient vus par aucun test : tests ajoutés, 189 au
    total.
  Essais refaits après correction : mise à niveau d'une base déjà migrée, base arrêtée puis
  figée, verrou de 85 s, arrêt sur une erreur définitive de Kafka (code de sortie 1).
- Deuxième relecture, des seules corrections, dans les mêmes conditions : un point bloquant,
  ajouté par la limite de 4,5 s, corrigé à la demande d'Abdessamad. Si la base se figeait plus
  de 9 s pendant la transaction d'un import, le pilote rendait à la réserve une connexion dont
  la transaction était encore ouverte : l'événement était noté sans que le livre change, et un
  livre créé avec la réponse 201 pouvait disparaître. Une connexion dont une requête dépasse le
  délai est maintenant fermée (`ClientBorne`). Vérifié avec un vrai PostgreSQL, figé pendant
  l'INSERT, l'UPDATE puis le COMMIT, et par deux tests de plus (191).
- Ce qui reste fragile :
  - un POST qui répond 503 parce que la base est figée peut quand même créer le livre quand elle
    repart : recommencer peut donc créer un doublon ;
  - la deuxième migration ne connaît que le dernier événement de chaque livre : un événement
    plus ancien, reçu de nouveau après la mise à niveau, serait appliqué ;
  - `TimeoutNegativeWarning` au démarrage : KafkaJS 2.2.4, qui n'est plus maintenu, calcule un
    délai négatif, que Node.js remplace par 1 ms. Sans effet observé ; non masqué ;
  - la table `evenements_traites` grandit d'une ligne par import, sans nettoyage ;
  - la limite de 4 s par requête SQL vaut aussi pour les migrations : une future migration
    longue devra la lever ;
  - la recherche ignore la casse, pas les accents, et son index aide peu sous trois lettres ;
  - si Kafka est absent au démarrage, le service s'arrête : Docker devra le relancer ;
  - les lignes écrites par KafkaJS lui-même n'ont pas de `x-request-id` ;
  - qui atteint directement le port 3102 peut falsifier son identité : la passerelle doit être
    le seul accès ;
  - les paramètres d'adresse `__proto__` et `constructor` sont ignorés, au lieu de donner 400 ;
  - Kafka n'a pas de volume : `docker compose down` efface les événements non traités ;
  - image Docker non faite : à vérifier en B7.
- Correction reportée, faite depuis (voir le jalon B1) : auth répondait 500 sans sa base, et
  avait le même message d'erreur vide au démarrage.
- Commits :
  - `964c087` `catalogue: créer la base du service (configuration, journaux, erreurs, santé)`
  - `2c64598` `catalogue: créer la table livres et son index de recherche par une migration`
  - `8afdd23` `catalogue: ajouter la liste, la fiche et la création des livres`
  - `9ac27ea` `catalogue: rendre un livre disponible à la réception de contenu.importe`
  - `d7c1b14` `catalogue: citer la cause d'un démarrage impossible`
  - `f3044d3` `docs: compléter le journal du jalon B3`
  - `51fd5cf` `catalogue: répondre 503 sans la base, borner les requêtes et retenir les
    événements traités`
  - `5cf09f5` `docs: contrat (503) et relecture du jalon B3`

### Jalon B4 · Le service contenu

- Date et durée : 24 décembre, 3 heures
- Qui pilotait : Zakaria, pendant qu'Abdessamad préparait B3.
- Agent : Claude Code 2.1.353 (modèle Claude Opus 5.5). Branche : `feat/b4-contenu`.
- Prompt : celui de `docs/prompts-jalons.md`, en parallèle de B3 : les deux services ne
  partagent que l'événement `contenu.importe`.
- Ce que l'agent a fait : `apps/contenu` (NestJS 12.6, Mongoose 9.13, KafkaJS 2.2.4) :
  - import multipart réservé aux enseignants (401, 403 avant la lecture du fichier) ;
    découpage du contrat dans une fonction pure (`chapitres/decoupage.ts`) ; 400 pour un
    fichier sans texte ou non UTF-8, 413 au-delà de 2 Mo ; publication de `contenu.importe`
    (clé `livreId`, en-tête `x-request-id`, enveloppe du contrat), puis 202 ;
  - lecture des chapitres, des résultats, et des médias en flux GridFS avec plages (206,
    416), sans charger le fichier en mémoire ;
  - routes internes pour traitement, idempotentes sur `requeteId` (index unique) ;
  - `/sante/pret` : MongoDB, et le topic `mozart.contenu.importe` sur Kafka.
- Choix à valider par l'équipe :
  - les routes `POST /internal/resultats…` renvoient `{ resultatId, mediaId? }` en 201 comme
    en 200 ; le contrat ne dit pas le corps du 200. B6 (traitement) peut s'y fier ;
  - Kafka injoignable pendant un import : 503. Le texte est déjà enregistré, l'enseignant
    réimporte le même fichier ;
  - MongoDB tourne sans jeu de réplicas, donc sans transaction : un réimport remplace les
    chapitres un par un, puis supprime les numéros en trop. Deux imports simultanés du même
    livre peuvent se mélanger ;
  - un titre de chapitre vide devient « Chapitre n », comme dans la passerelle simulée.
- Problèmes rencontrés et corrections :
  - `.env` racine encore à « a-changer » : mots de passe aléatoires générés sur le poste,
    jamais affichés ; `apps/contenu/.env` et `apps/auth/.env` créés de la même façon ;
  - téléchargement des images Docker interrompu (délai dépassé) : Docker Desktop redémarré,
    images retéléchargées par Zakaria ;
  - KafkaJS : « Limiting retries for the idempotent producer may invalidate EoS
    guarantees » : les essais du client sont revenus aux valeurs par défaut (`cc959a6`) ;
  - KafkaJS, premier envoi sur un broker neuf : `InitProducerId` « coordinator is loading »,
    réessayé seul avec succès.
- Vérifications lancées et résultat :
  - lint, build et 51 tests sur 51, sans Docker (MongoDB et Kafka remplacés par des
    doubles) ;
  - avec MongoDB, Kafka, auth et la passerelle réels, par le port 8080 : `/sante/pret` 200 ;
    import de `docs/exemple-livre.txt` 202 `{ nbChapitres: 3, nbMots: 127 }` ; sans jeton
    401, étudiant 403, 2 Mo + 1 octet 413 ; chapitres 200 (3, page de titre ignorée) ;
    chapitre 2 200 pour un étudiant, 401 sans jeton, 99 → 404 ; `/internal` 404 par la
    passerelle, 200 en direct ; réimport du même livre 202, toujours 3 chapitres ;
  - Kafka : un message sur la partition 1, clé `livreId`, en-tête
    `x-request-id: verif-b4-import`, `correlationId` identique ;
  - résumé interne 201 puis 200, même `resultatId` ; WAV de 50 000 octets 201 puis 200, un
    seul fichier dans `audios.files` ; média 200 (octets identiques), `bytes=1000-1999` 206,
    `bytes=-100` 206, `bytes=50000-` 416 `bytes */50000`, sans jeton 401 ;
  - MongoDB : index uniques `{ livreId, numero }` et `{ requeteId }`.
- Ce qui reste fragile :
  - « le livre devient disponible dans le catalogue » n'est pas vérifié : catalogue (B3)
    n'existe pas encore. À refaire après la fusion de B3 ;
  - KafkaJS 2.2.4, plus maintenu, affiche `TimeoutNegativeWarning` avec Node.js 24
    (`requestQueue/index.js`) ; sans effet, mais catalogue, requetes et traitement l'auront
    aussi ;
  - un audio est gardé en mémoire (32 Mo au plus) le temps de le copier dans GridFS ;
  - image Docker non faite : à vérifier en B7.
- Commits :
  - `2281d37` `contenu: créer le service (import, chapitres, résultats, audio par plages)`
  - `cc959a6` `contenu: laisser les essais de KafkaJS par défaut pour le producteur idempotent`
  - après la relecture : `4576041`, `eb55856`, `1a2b4d5`, puis
    `contenu: vérifier le tri des chapitres ; journal de la relecture B4`
- Relecture indépendante, le 24 décembre, par une autre session de Claude Code qui n'avait
  pas écrit le code, sur `155a2d7` (B4 déjà fusionné, PR #16) :
  - verdict : aucun point bloquant ; contrat conforme en vrai (import, plages, routes
    internes idempotentes, 8 envois simultanés → un seul 201, `contenu.importe` conforme) ;
  - important : les tests remplaçaient MongoDB, GridFS et la publication par des doubles ;
    11 mutations volontaires sur 24 passaient inaperçues (index uniques, `end` de GridFS,
    réimport plus court, clé, en-tête, `correlationId` et `type` de l'événement, doublon,
    tri, relecture avant écriture) ;
  - mineurs : MongoDB en panne → 500 au lieu de 503 ; `requeteId` en majuscules → un second
    résultat ; un même `requeteId` sur l'autre route renvoie le résultat existant.
- Corrections après la relecture (plan présenté, accepté par Zakaria « sans le 409 »), sur
  la branche `fix/b4-relecture` :
  - mineurs 1 et 2 (`4576041`) : `estPanneBase` pour MongoDB (réseau, choix de serveur,
    attente de connexion dépassée, serveur en arrêt) → 503 et une ligne de journal ;
    `requeteId` et `livreId` des routes internes en minuscules ;
  - important (`eb55856`, `1a2b4d5`, puis le commit de ce journal) : test de `PublicationService` avec un faux Kafka ;
    `npm run test:integration` contre le vrai MongoDB, dans des collections et un seau
    préfixés `essai_…`, supprimés à la fin ; `npm test` reste sans Docker ;
  - laissé à l'équipe : le mineur 3 (409 si le type diffère) n'est pas appliqué, choix de
    Zakaria ; le contrat des routes internes ne prévoit pas ce cas.
- Vérifications après les corrections :
  - lint, build, 70 tests sur 70 (`npm test`), 11 sur 11 (`npm run test:integration`,
    MongoDB réel) ; aucune collection `essai_` restante ;
  - les 11 mutations non détectées, rejouées une à une sur une copie temporaire : 10
    détectées au premier essai ; la onzième (chapitres non triés) passait parce que MongoDB
    lisait l'index `{ livreId, numero }`, déjà trié ; le test du tri se fait désormais sur
    une collection sans index : 11 sur 11 ;
  - catalogue (B3) et contenu lancés depuis leur `dist`, appelés en direct avec les en-têtes
    d'identité de la passerelle : fiche créée « brouillon », import 202 `{ nbChapitres: 3,
    nbMots: 127 }`, fiche « disponible », 3 chapitres, 127 mots, environ 1 s après ; le
    `x-request-id` de l'import se retrouve dans le journal du catalogue. Le point fragile
    « le livre devient disponible » est donc vérifié ;
  - non vérifié en vrai : le 503 avec MongoDB coupé (les conteneurs sont partagés ; couvert
    par les tests), l'import par la passerelle avec un vrai compte enseignant.

### Hors jalon · Nouvelle direction visuelle « Atelier » de l'interface

- Date : 24 décembre (commits de 12 h 47 à 13 h 32, après une étape de maquettes).
- Qui pilotait : Zakaria, en attendant la fin de B3.
- Agent : Claude Code 2.1.353 (modèle Claude Opus 5.5), dans la session qui a ensuite fait
  B5. Branche : `feat/design-interface`, créée depuis `main` ; PR #17.
- Ce n'est pas un jalon du prof : aucun prompt de `docs/prompts-jalons.md` ne le demande.
  Ni `META_PROMPT` ni plan validé avant le code ; à la place, trois maquettes comparées
  (choix « B · Atelier »), puis une page à la fois, chacune vérifiée à l'écran avant la
  suivante.
- Ce que l'agent a fait (`apps/web` et `docs/direction-artistique.md` seulement) : polices
  Inter et Space Grotesk (Newsreader gardée pour les livres), surfaces claires et cartes
  blanches, barre latérale pétrole, puis la fiche et le lecteur, les demandes et les états,
  la connexion et l'inscription, l'espace enseignant. Charte : nouvelle section 0.
- Écart avec une consigne du prof : le prompt F0 demande « un en-tête avec le nom
  « MOZART Lecture » et les liens « Catalogue » et « Connexion » ». L'en-tête est remplacé
  par une barre latérale qui porte le nom et les mêmes liens (en haut de la page sur
  mobile). À faire confirmer par le prof, ou à défaut par l'équipe.
- Gardé tel quel : les quatre couleurs imposées par le skill (`--primary` #0E3B43,
  `--ring` #1F7A8C, `--accent` #EAF2F2, `--mise-en-avant` #E8743B), l'orange réservé à la
  position courante et à « en cours » ; aucun contrat, aucune version, aucun service.
- Erreurs repérées et corrections : une icône passée d'un composant serveur à un composant
  client (« Functions cannot be passed directly to Client Components »), remplacée par
  l'élément rendu ; une tuile de durée qui débordait sur la fiche ; le lecteur audio
  confondu avec la ligne active de « Mes demandes » ; un remplacement CSS qui avait élargi
  la couverture de la fiche publique, remis avant le commit.
- Vérifications lancées et résultat : à chaque page, `npm run lint`, `npx tsc --noEmit`,
  `npm run build` et `npm test` (249 sur 249, dont les contrastes et les couleurs imposées
  dans `tests/theme.test.mjs`) ; rendu vérifié contre la passerelle simulée en clair, en
  sombre et à 375 px. Le badge orange « En cours » n'a pas été vu à l'écran (la passerelle
  simulée termine trop vite).
- Ce qui reste fragile :
  - la PR #17 a été fusionnée par Zakaria moins d'une minute après son ouverture, sans
    relecture d'Abdessamad. La charte dit que ses règles se changent avec l'équipe : la
    relecture reste à faire, après coup ;
  - Google Fonts injoignable pendant le développement : rendu vu avec les polices de
    secours seulement.
- Commits : `7b4cba2` `web: direction Atelier (thème, barre latérale, catalogue)`,
  `3d6b54e` `web: fiche et lecteur en Atelier`, `eade2be` `web: demandes et états en
  Atelier`, `0117b83` `web: connexion et inscription en Atelier`, `05ccb3a` `web: espace
  enseignant en Atelier`.

### Jalon B5 · Le service requetes

- Date et durée : 24 décembre, environ 1 heure
- Qui pilotait : Zakaria, pendant qu'Abdessamad finissait B3.
- Agent : Claude Code 2.1.353 (modèle Claude Opus 5.5). Branche : `feat/b5-requetes`, créée
  depuis `main` à `2abb7de`.
- Prompt : celui de `docs/prompts-jalons.md`, sans précision ajoutée. B5 ne dépend pas de
  B3 : requetes n'appelle pas le catalogue et ne lit aucun de ses événements.
- Écarts avec la méthode du prof (`docs/META_PROMPT.md`, `docs/prompts-jalons.md`) :
  - pas de session neuve : B5 a été fait dans la session du design « Atelier », sans le
    prompt de démarrage ni l'étape « Avant toute chose » ;
  - pas de plan présenté ni accepté avant le code : sur « Oui, démarre B5 », l'agent a lu
    le prompt, les trois skills et les contrats, puis il a codé directement ;
  - les commits ont été faits par l'agent, pas par l'équipe après relecture.
  Pour rattraper la relecture, une session indépendante, qui n'a pas écrit le code, relit
  la branche (voir « Relecture » ci-dessous). B6 reprendra la méthode complète.
- Plan de l'agent : aucun plan soumis (voir ci-dessus). Le découpage suivi : socle repris
  du catalogue, migration, routes et idempotence, outbox et relais, consommateur des
  statuts, tests, essai réel.
- Ce que l'agent a fait : `apps/requetes` (NestJS 12.6, TypeORM 1.1, KafkaJS 2.2.4) :
  - tables `requetes` et `outbox` par une migration ; index unique
    `(utilisateur_id, cle_idempotence)`, index de « Mes demandes », index partiel des
    messages en attente ; contraintes `CHECK` pour le type, le statut, le chapitre ;
  - `POST /api/v1/requetes` : validation (400), identité de la passerelle (401) ; même clé,
    même utilisateur : 200 et la même demande ; sinon la demande et son message
    `requete.soumise` dans une seule transaction, puis 202 et `Location`. Deux envois
    simultanés de la même clé : le second relit la demande du premier ;
  - `GET /api/v1/requetes` (50 plus récentes) et `GET /api/v1/requetes/{id}` (404 pour la
    demande d'un autre) ;
  - relais de l'outbox : un passage toutes les `OUTBOX_INTERVALLE_MS`, jamais deux à la
    fois ; 100 messages au plus, pris dans l'ordre avec `FOR UPDATE SKIP LOCKED` (deux
    instances ne prennent pas les mêmes) ; publiés un par un, il s'arrête au premier échec ;
  - consommateur de `mozart.requetes.statuts` (groupe `requetes`) : l'UPDATE ne passe que
    depuis un statut antérieur, donc un statut relu ou en retard est ignoré ; offset validé
    après le traitement ; 3 nouveaux essais (1, 2, 4 s) si la base ne répond pas.
- Repris du catalogue (branche `feat/b3-catalogue`, pas encore fusionnée) : `commun/`
  (journaux, Problem Details, 503 sans la base), `kafka/` (serveur, suivi de santé, arrêt
  définitif), la configuration et la forme du consommateur. Les services ne partagent pas de
  code : si la relecture de B3 corrige l'un de ces fichiers, corriger aussi la copie de
  requetes.
- Choix à valider par l'équipe :
  - `Idempotency-Key` : 1 à 200 caractères ASCII visibles, sinon 400 (le contrat ne donne
    pas de format ; la passerelle simulée accepte 1 à 200 caractères) ;
  - la même clé avec un autre corps renvoie quand même la demande d'origine, en 200 ;
  - `echec` sans `erreur` : la demande échoue avec « Le traitement a échoué. » ; l'erreur
    est coupée à 500 caractères. `termine` sans `resultatId` valide est refusé et
    journalisé ;
  - le `mediaId` reçu n'est pas gardé : la ressource Requete du contrat n'en a pas ;
    l'interface le lit dans le résultat.
- Problèmes rencontrés :
  - Kafka marqué « unhealthy » par Docker : sa commande de santé met plus de 10 s à
    répondre sur ce poste, mais le broker fonctionne (topics listés, messages lus). À
    surveiller en B7, où les services attendent la santé de Kafka.
- Vérifications lancées et résultat :
  - lint, build et 151 tests sur 151, sans Docker (base remplacée par un double), dont les
    transitions de statut, l'idempotence (même clé, autre utilisateur, envois simultanés) et
    l'ordre de l'outbox ;
  - avec PostgreSQL, Kafka, auth et la passerelle réels, par le port 8080 : `/sante/pret`
    200 ; sans jeton 401 ; type `TRADUCTION` 400 ; première demande 202 et `Location` ;
    même clé 200 et même `id`, sans nouveau message dans l'outbox ; liste 200 ; demande d'un
    autre étudiant 404 ;
  - Kafka : le message sur la partition 2, clé `requeteId`, en-tête
    `x-request-id: verif-b5-premiere`, `correlationId` identique ; `publie_le` rempli ;
  - statuts publiés à la main : `en_cours`, `termine`, puis un `en_cours` et un `echec` en
    retard : la demande reste `termine` avec son `resultatId` ; groupe `requetes` à jour
    (retard 0) ;
  - comptes d'essai `essai.b5.…@mozart.test` créés dans la base `auth` locale, avec des
    mots de passe aléatoires jamais affichés.
- Ce qui reste fragile :
  - Kafka arrêté pendant que le service tourne : couvert par les tests seulement, pas
    essayé en vrai (le broker est partagé) ;
  - le relais garde sa transaction ouverte pendant l'envoi à Kafka (5 s par message au
    plus) ; PostgreSQL la ferme après 15 s d'inactivité ;
  - la suite complète (une demande « terminée ») attend traitement (B6) ;
  - image Docker non faite : à vérifier en B7.
- Relecture indépendante, le 24 décembre, par une autre session de Claude Code qui n'avait
  pas écrit le code, sur une copie de la branche à `bd85124` (`git worktree --detach`) :
  - verdict : la PR peut être ouverte ; aucun point bloquant ; contrat conforme, rejoué par
    le port 8080 et dans Kafka (dont 10 envois simultanés de la même clé : un 202, neuf 200,
    une seule demande, un seul message) ; base coupée par un proxy TCP : 503, puis retour à
    200 ;
  - important 1 : un `echec` dont l'erreur contient le caractère nul (U+0000) est refusé par
    PostgreSQL (22021) ; le consommateur le réessayait comme une panne, sans valider
    l'offset : partition bloquée pour toujours, reproduit sur le vrai consommateur ;
  - important 2 : les tests remplaçaient le dépôt par un double en mémoire ; 13 mutations
    volontaires du code sur 26 passaient inaperçues (outbox, transaction, UPDATE
    conditionnel, relais, clé et en-tête Kafka, lectures limitées à l'utilisateur, tri) ;
  - mineurs : même clé avec un autre corps (200, le brouillon IETF conseille 422) ; deux
    journaux trompeurs ; transaction du relais ouverte pendant les envois ; 503 en 9,2 s
    quand la base est figée, près des 10 s de la passerelle ; socle copié de B3 et un seul
    gros commit ;
  - non vérifié par la relecture : Kafka coupé pendant que le service tourne, le message
    poison sur le vrai Kafka partagé, deux relais sous charge.
- Corrections après la relecture (plan présenté, accepté par Zakaria, puis appliqué) :
  - important 1 (`b233af9`) : le caractère nul et les caractères de contrôle sont retirés
    du message d'erreur ; le consommateur ne réessaie et ne relit que les pannes passagères
    de la base (`estPanneBase`, délai dépassé) ; une erreur définitive est journalisée et
    l'offset validé ;
  - important 2 (`c52ee91`, puis le commit de ce journal) : test du relais avec un faux
    Kafka ; `npm run test:integration` contre le vrai PostgreSQL, dans un schéma temporaire
    supprimé à la fin (garde-fou sur le schéma courant), lecture par index interdite pour
    que l'ordre de l'outbox ne tienne qu'à son `ORDER BY` ; le message poison y est rejoué ;
    `npm test` reste sans Docker ;
  - mineurs 2 et 3 : journaux corrigés ; `idle_in_transaction_session_timeout` de 15 s ;
  - laissés à l'équipe : 200 ou 422 pour la même clé avec un autre corps (il faudrait
    changer le contrat) ; le 503 en 9 s ; l'historique n'est pas réécrit.
- Vérifications après les corrections : lint, build, 158 tests sur 158 (`npm test`) et
  15 sur 15 (`npm run test:integration`, PostgreSQL réel) ; les vraies tables `requetes` et
  `outbox` inchangées, aucun schéma d'essai restant. Les 13 mutations que la relecture
  avait vues passer, rejouées une à une sur la copie de relecture : 12 détectées au premier
  essai ; la treizième (outbox sans `ORDER BY`) passait parce que PostgreSQL lisait l'index
  partiel, déjà trié ; après le test ajouté, 13 sur 13. L'app s'est fermée pendant ce
  travail : aucun fichier muté ni schéma d'essai n'est resté.
- Commits :
  - `e8da997` `requetes: créer le service (demandes, idempotence, outbox, statuts)`
  - `b233af9` `requetes: ne plus bloquer une partition sur une erreur définitive`
  - `c52ee91` `requetes: tester le relais et le SQL du dépôt contre PostgreSQL`
  - `requetes: vérifier l'ordre de l'outbox ; journal de la relecture B5`
  - et pour le journal seul : `bd85124`, `8602cae`

### Jalon B6 · Le service traitement

- Date et durée : 24 décembre, durée : 3h
- Qui pilotait : Abdessamad. Relecteur prévu : à compléter.
- Agent : Claude Code (version à compléter). Branche : `feat/b6-traitement`.
- Prompt : `docs/META_PROMPT.md`, puis le prompt B6, découpé en 5 étapes avec un arrêt, une
  relecture et un commit après chacune.
- Plan de l'agent : accepté avec deux précisions (preuve qu'un statut en retard ne fait pas
  reculer une demande ; limite d'une longue panne de contenu à noter ici).
- Décisions :
  - 1 essai et 3 reprises (1, 2, 4 s) pour une panne passagère de contenu ; aucune reprise pour
    un chapitre introuvable ou vide ;
  - l'offset n'est validé qu'après la publication du statut final ; un message peut donc être
    relu, et contenu garde un seul résultat par demande ;
  - un envoi à Kafka est abandonné après 5 s, puis le message est relu ;
  - un signe de vie toutes les 3 s pendant tout le traitement ;
  - un message invalide dont le `requeteId` est lisible donne `echec` ; sinon il est journalisé
    et passé ;
  - sans espeak-ng, l'audio échoue avec un message clair et le service reste prêt.
- Vérifications lancées et résultat :
  - lint, build et 217 tests sur 217, sans Docker ;
  - sur un Kafka jetable, avec un faux contenu, 9 essais conformes : résumé, message en double,
    chapitre introuvable, contenu en panne, service tué avant `termine`, demandes reçues service
    éteint, Kafka arrêté 69 s, deux instances, traitement de 40 s ;
  - Kafka gelé pendant l'envoi du statut : offset inchangé, statut arrivé en retard, message relu,
    demande restée `termine` selon le code de requetes (base remplacée par une mémoire) ;
  - Kafka arrêté : `/sante/pret` 503, puis 200 environ 38 s après son retour, sans redémarrage ;
    erreur définitive de KafkaJS : arrêt avec le code 1 ;
  - avec les vrais services et l'interface : résumé `termine`, audio `echec` avec son message, même
    `x-request-id` de web à traitement et contenu, retard du groupe `traitement` à 0 ;
  - données d'essai supprimées ensuite, sauf les messages Kafka, déjà lus.
- Problèmes rencontrés :
  - deux `npm ci` lancés en même temps dans `apps/requetes`, par le pilote et par l'agent : celui de
    l'agent a été arrêté, puis les fichiers comparés à une copie saine, sans différence ;
  - sous Windows, un arrêt normal par signal rend aussi le code 1 : cela vient de la plateforme.
- Ce qui reste fragile :
  - si contenu reste en panne plus longtemps que les reprises, la demande finit en `echec` et
    l'étudiant doit la refaire ;
  - résumé extractif : le singulier et le pluriel comptent comme deux mots ; une citation entre
    guillemets droits peut être coupée ; des phrases sans majuscule ne sont pas séparées ;
  - si un chapitre est supprimé entre l'enregistrement et une relecture, la demande finit en
    `echec` alors que son résultat existe ;
  - une seule voix : un livre anglais est lu avec un accent français ;
  - vrai espeak-ng jamais essayé, image Docker non faite : à vérifier en B7 ;
  - après un arrêt brutal, la reprise a pris 29 s : Kafka attend avant d'exclure l'ancien
    consommateur ;
  - `TimeoutNegativeWarning` au démarrage : défaut connu de KafkaJS 2.2.4, non masqué.
- Relecture indépendante : à venir.
- Commits :
  - `da92896` `traitement: créer la base du service (configuration, journaux, erreurs, santé)`
  - `c4d527e` `traitement: ajouter le résumé extractif et la coupe du texte pour l'audio`
  - `1a15e87` `traitement: traiter une demande de bout en bout, avec reprises et synthèse vocale`
  - `6c28e45` `traitement: consommer les demandes et publier leurs statuts sur Kafka`

### Hors jalon · Import de livres du domaine public (24 décembre)

- Demande de l'équipe : B6, B7 et B8 restent à Abdessamade. Notre apport est d'enrichir le
  catalogue par scraping, comme le professeur l'a proposé. Les deux sources retenues sont
  Project Gutenberg et Wikisource ; le détail est dans `docs/import-livres.md`.
- Recherche sur GitHub : `garethbjohnson/gutendex` (API du catalogue Gutenberg, retenue),
  `c-w/gutenberg` et `pgcorpus/gutenberg` (Python, pour le corpus entier, trop lourds ici),
  quelques outils pour Wikisource et Gallica, peu suivis (Gallica donne surtout des images).
  Le script est écrit de zéro, en Node.js sans dépendance, comme les autres de `scripts/`.
- Ajouts : `scripts/importer-livres.mjs` et `scripts/import-livres/` (texte, html, reseau,
  gutenberg, wikisource, mozart, tests) ; `docs/import-livres.md` ; une ligne du README.
  Aucun service ni contrat touché : le script passe par l'API publique.
- Constaté pendant le travail : gutendex.com répondait 522 (serveur d'origine injoignable).
  D'où le recours au catalogue hors ligne `pg_catalog.csv.gz` du miroir `gutenberg.pglaf.org`.
  Une page Wikisource d'homonymie était prise pour un livre de 32 mots : les livres de moins
  de 500 mots sont maintenant écartés.
- Vérifications : 12 tests sur 12 (`node --test scripts/import-livres/import-livres.test.mjs`).
  Contre la passerelle simulée : *Candide* (Gutenberg 4650, 31 chapitres, 33 268 mots),
  *Le Fantôme de l'Opéra* (62215, 29 chapitres, 100 447 mots) et *Le Tour du monde en
  quatre-vingts jours* (Wikisource, 37 chapitres, 69 116 mots, 1873) sont importés et
  deviennent « disponible » ; un second import de *Candide* est ignoré comme doublon.
  En mode essai : 3 recueils de la catégorie « Contes et Nouvelles de Maupassant » et
  2 romans de Verne (recherche Gutenberg).
- Non vérifié : contre les vrais services dans Docker (B7 n'est pas fini) ; une très grosse
  œuvre à plusieurs tomes sur Wikisource (le seuil de 2 Mo l'arrête en cours de lecture) ;
  le script avec Gutendex en état de marche (seule une liste de livres en français y a été
  lue à la main, avant sa panne ; le script a toujours basculé sur le catalogue hors ligne).
- Version de Node.js : la machine a la 24.20 ; le script n'emploie que `fetch`, `parseArgs`,
  `zlib` et `node:test`, présents depuis la 22.

### Jalon B7 · Tout MOZART dans Docker

- Date et durée : 25 décembre, durée : à compléter.
- Qui pilotait : à compléter. Relecteur prévu : à compléter.
- Agent : Claude Code (version à compléter). Branche : `feat/b7-conteneurs`, partie de
  `fix/b6-audio` (B6 et ses corrections), avec `main` fusionné.
- Plan de l'agent : accepté, avec l'ajout d'une sonde de santé à web dans `compose.yaml`.
- Fait :
  - un `Dockerfile` et un `.dockerignore` pour chacune des sept applications ; espeak-ng dans
    l'image de traitement ; `output: "standalone"` pour web ;
  - la sonde de web lit `/connexion`, qui n'appelle pas la passerelle sans session.
- Écart avec le modèle du skill : les dépendances de production sont installées dans une étape
  à part (`npm ci --omit=dev`), à la place de `npm prune --omit=dev`. Deux constructions sont
  restées figées sur `npm prune`. Rejoué avec assez de mémoire : 50 s pour contenu, plus de 60 s
  (arrêté) pour catalogue. Le skill n'a pas été modifié.
- Correction de la relecture de B6 : elle disait qu'espeak-ng 1.52 perd la dernière lettre du
  texte. C'est vrai du code d'origine, pas du paquet Debian de notre image (1.52.0+dfsg-5), qui
  le corrige : avec ou sans fin de ligne, le son est identique. La fin de ligne ajoutée par
  `2c638fc` reste, sans effet dans l'image ; les commentaires sont corrigés.
- Vérifications lancées et résultat :
  - `docker compose --profile app up -d` : les dix conteneurs « healthy », aucun redémarrage ;
  - `node --env-file=.env scripts/recette.mjs` : 26 critères sur 26, deux fois ;
  - aucun des sept secrets de `.env` dans les images ni dans leur historique ; aucun outil de
    développement ; processus lancés par l'utilisateur `node` ;
  - navigateur, sur http://localhost:3000 : inscription, catalogue, lecture, résumé, puis audio
    de 21 s chargé par le lecteur ;
  - arrêt de web, passerelle et traitement en 4 s ;
  - traitement : lint et 230 tests sur 230 ; web : lint et 249 tests sur 249.
- Problèmes rencontrés :
  - poste de 8 Go : avec un autre projet Docker lancé en même temps, la mémoire était épuisée et
    Docker ne répondait plus. Il a fallu arrêter cet autre projet, puis construire les images une
    par une ;
  - les erreurs `GroupCoordinator` de KafkaJS dans les premières secondes sont passagères.
- Ce qui reste fragile :
  - l'import d'un livre par l'enseignant est vérifié par la recette (API), pas dans le navigateur ;
  - la construction de web demande Internet : `next/font` télécharge les polices ;
  - `docker compose up --build` construit les images en parallèle : lourd sur 8 Go ;
  - la sonde de Kafka lance un programme Java toutes les 10 s : 6 à 10 s et plus d'un cœur sur ce
    poste. Deux sondes sur cinq ont dépassé la limite de 10 s, sans rendre Kafka « unhealthy »
    (il faut 12 échecs de suite). À décider : l'espacer et allonger sa limite.
- Relecture indépendante : à venir.

### Jalon B8 · Recette, mise à l'échelle et pannes

- Date et durée : 25 décembre, durée : à compléter.
- Qui pilotait : à compléter. Relecteur prévu : à compléter.
- Agent : Claude Code (version à compléter). `docs/prompts-jalons.md` prévoit B8 sans agent.
  Étapes 1 à 5 lancées à la main, l'agent servant de guide ; étapes 6 à 8 lancées par l'agent, à
  la demande du pilote. Le plan et cette entrée sont aussi de l'agent.
- Conditions : tout MOZART dans Docker (B7), poste de 8 Go, `DELAI_TRAITEMENT_MS` à 2000. Limite
  de la passerelle portée à 5 000 requêtes par minute pendant les essais, par un fichier Compose
  temporaire hors du dépôt, puis remise à 300.
- Vérifications lancées et résultat :
  1. recette avant les essais : 26 critères sur 26, p95 du catalogue à 12 ms ;
  2. limite de la passerelle : 5 000, vérifiée dans le conteneur ;
  3. une instance, 30 demandes : 63,3 s, 0 échec ; demandes acceptées en 38 ms en moyenne ;
  4. trois instances, 30 demandes : 29,9 s, 0 échec, 2 partitions chacune. Gain de 2,1 et non de
     3 : la clé répartit les demandes par partition, et les instances en ont reçu 5, 11 et 14 ;
     la durée est celle de la plus chargée ;
  5. traitement arrêté : 24 demandes acceptées, en attente dans Kafka (retard de 24), toutes
     terminées après le redémarrage. C'étaient deux lots de 12 : le script du premier a été
     interrompu, ses demandes ont abouti quand même ;
  6. une instance sur trois tuée (`docker kill`) pendant 30 demandes : 45,8 s, 0 échec. Elle
     avait déjà enregistré le résultat de la demande `0dd11765` ; une autre instance l'a reprise
     environ 29 s plus tard et contenu a rendu le même résultat, sans doublon ;
  7. Kafka arrêté : 12 demandes acceptées en 389 ms, gardées dans l'outbox. Après le redémarrage,
     outbox vide en moins de 18 s, traitement reparti en moins de 45 s, 12 sur 12 terminées. Aucun
     service n'a redémarré ;
  8. réglages normaux rétablis (une instance, limite de 300) : recette à 26 sur 26, p95 à 17 ms.
  - Bilan avant la dernière recette : 134 demandes, toutes `termine`, et 134 résultats dans
    contenu, un par demande.
- Décision : la sonde de Kafka reste telle quelle (point noté « à décider » en B7).
- Ce qui reste fragile :
  - après la mort brutale d'une instance, ses demandes attendent environ 30 s ;
  - Kafka ne s'est pas arrêté dans les 10 s laissées par Docker, qui l'a tué (code 137) ; aucune
    demande perdue ici ;
  - Kafka n'a toujours pas de volume : `docker compose down` efface ses messages ;
  - non essayé : 6 instances (maximum d'ENF-02), 8 instances, panne de PostgreSQL, de MongoDB ou
    de contenu ;
  - la limite de 300 requêtes par minute gêne `scripts/charge.mjs` avec 30 demandes.
- Relecture indépendante : à venir.
