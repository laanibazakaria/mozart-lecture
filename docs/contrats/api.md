# Contrat de l'API de MOZART Lecture (version 1)

Source de vérité de l'API publique : toute modification commence ici, avant le code.
Toutes les routes passent par la passerelle (http://localhost:8080 en développement).
`scripts/passerelle-simulee.mjs` en est une implémentation exécutable, en mémoire, et
`scripts/recette.mjs` vérifie qu'une implémentation le respecte.

## Conventions

- JSON en UTF-8 ; dates au format ISO 8601 en UTC ; identifiants UUID v4, sauf
  `resultatId` et `mediaId`, identifiants MongoDB de 24 caractères hexadécimaux.
- Erreurs au format Problem Details (RFC 9457), type `application/problem+json` :
  `{ "type", "title", "status", "detail", "instance" }`.
- Authentification : `Authorization: Bearer <jeton>`. Le jeton est un JWT RS256 émis par
  auth, avec l'en-tête `kid` de sa clé (émetteur `mozart-auth`, audience `mozart`, durée
  3 600 s). Revendications : `sub` (identifiant), `role` (`etudiant` ou `enseignant`), `nom`.
- La passerelle ajoute `x-request-id` à chaque requête et le renvoie dans la réponse ; elle
  reprend celui du client s'il est valide (128 caractères au plus : lettres, chiffres, `-`,
  `_`). Elle transmet l'identité aux services par `x-utilisateur-id`
  et `x-utilisateur-role`, après avoir supprimé ces en-têtes s'ils viennent du client.
- Pagination : paramètres `page` (défaut 1) et `taille` (défaut 20, maximum 100).
- La ressource d'un autre utilisateur répond 404, jamais 403.
- Les routes `/internal/...` ne sont jamais exposées par la passerelle (404).

## Routes publiques (via la passerelle)

| Méthode et chemin | Service | Accès | Succès | Erreurs |
|---|---|---|---|---|
| POST /api/v1/auth/inscription | auth | public | 201 Utilisateur | 400, 409 |
| POST /api/v1/auth/connexion | auth | public | 200 Session | 400, 401 |
| GET /api/v1/auth/moi | auth | connecté | 200 Utilisateur | 401 |
| GET /api/v1/livres | catalogue | public | 200 Page de Livre | 400 |
| GET /api/v1/livres/{id} | catalogue | public | 200 Livre | 404 |
| POST /api/v1/livres | catalogue | enseignant | 201 Livre | 400, 401, 403 |
| PUT /api/v1/livres/{id}/contenu | contenu | enseignant | 202 Import | 400, 401, 403, 413 |
| GET /api/v1/livres/{id}/chapitres | contenu | public | 200 liste de Chapitre | aucune |
| GET /api/v1/livres/{id}/chapitres/{numero} | contenu | connecté | 200 ChapitreTexte | 401, 404 |
| GET /api/v1/resultats/{resultatId} | contenu | connecté | 200 Resultat | 401, 404 |
| GET /api/v1/medias/{mediaId} | contenu | connecté | 200 ou 206 audio/wav | 401, 404, 416 |
| POST /api/v1/requetes | requetes | connecté | 202 Requete | 400, 401 |
| GET /api/v1/requetes | requetes | connecté | 200 liste de Requete | 401 |
| GET /api/v1/requetes/{id} | requetes | connecté | 200 Requete | 401, 404 |

Toute route relayée peut aussi répondre, au format Problem Details : 429 si la limite de
débit est dépassée, avec l'en-tête `Retry-After` ; 502 si un service est injoignable ou coupe
la connexion ; 503 si le service répond, mais pas sa base, ou pas Kafka quand la route en a
besoin (import d'un texte) ; 504 s'il ne répond pas à temps (10 s, ou 3 s pour la clé publique
d'auth).

Chaque service expose aussi `GET /sante/vivant` et `GET /sante/pret` ; la passerelle
expose les siens sur le port 8080.

## Corps des requêtes

- Inscription : `{ "email", "motDePasse" (8 caractères au moins), "nom" }`. Elle crée
  toujours un compte `etudiant` ; l'adresse est enregistrée en minuscules.
- Connexion : `{ "email", "motDePasse" }`.
- Création d'un livre : `{ "titre", "auteur", "annee"?, "langue" ("fr", "en"...), "resume"? }`.
- Import du contenu : `multipart/form-data`, champ `fichier`, texte UTF-8 de 2 Mo au plus.
  Chaque ligne qui commence par `## ` ouvre un chapitre, dont elle donne le titre ; le texte
  placé avant la première de ces lignes (page de titre) est ignoré. Sans aucune ligne `## `,
  le texte entier forme le chapitre 1, « Texte intégral ». Le texte d'un chapitre est
  « rogné » (espaces de début et de fin retirés) ; `nbMots` compte ses suites de caractères
  séparées par des blancs : `texte.split(/\s+/).filter(Boolean).length`. Un fichier sans
  texte donne 400 ; un fichier de plus de 2 Mo donne 413. Un nouvel import remplace l'ancien.
- Recherche : `GET /api/v1/livres?q=hugo&langue=fr&page=1&taille=20` ; `q` cherche dans le
  titre et l'auteur, sans tenir compte de la casse ; seuls les livres `disponible` sont listés,
  triés par titre. `GET /api/v1/livres/{id}` renvoie un livre quel que soit son statut.
- Demande : `{ "livreId", "chapitre" (entier >= 1), "type" ("RESUME" ou "AUDIO") }`, avec
  l'en-tête facultatif `Idempotency-Key`. La même clé, pour le même utilisateur, renvoie
  200 et la demande déjà enregistrée, sans en créer une autre. La demande est acceptée sans
  vérifier le livre : un chapitre inexistant la fait passer en `echec`.
- Mes demandes : `GET /api/v1/requetes` renvoie les 50 demandes les plus récentes de
  l'utilisateur, de la plus récente à la plus ancienne.

## Ressources

- Utilisateur : `{ "id", "email", "nom", "role" }`.
- Session : `{ "jeton", "expireDans": 3600, "utilisateur": Utilisateur }`.
- Livre : `{ "id", "titre", "auteur", "annee", "langue", "resume", "statut"
  ("brouillon" ou "disponible"), "nbChapitres", "nbMots", "creeLe", "majLe" }`.
- Page : `{ "elements": [...], "total", "page", "taille" }`.
- Import : `{ "livreId", "nbChapitres", "nbMots" }`.
- Chapitre : `{ "numero", "titre", "nbMots" }` ; ChapitreTexte ajoute `"livreId"`, `"texte"`.
- Requete : `{ "id", "livreId", "chapitre", "type", "statut" ("en_attente", "en_cours",
  "termine" ou "echec"), "resultatId", "erreur", "creeLe", "majLe" }` ; la réponse 202
  porte l'en-tête `Location: /api/v1/requetes/{id}`.
- Resultat : `{ "id", "requeteId", "livreId", "chapitre", "type", "texte"?, "mediaId"?,
  "creeLe" }` : `texte` pour un résumé, `mediaId` pour un audio. Résultats et médias ne
  sont pas personnels : tout utilisateur connecté qui connaît l'identifiant peut les lire.
- Média : flux `audio/wav` ; `Accept-Ranges: bytes` ; un en-tête `Range` valide donne 206
  et `Content-Range`, une plage impossible donne 416.

## Routes internes (réseau Docker seulement, jamais via la passerelle)

| Méthode et chemin | Service | Usage |
|---|---|---|
| GET /.well-known/jwks.json | auth | clé publique des jetons, lue par la passerelle |
| GET /internal/livres/{id}/chapitres/{numero} | contenu | lecture du texte par traitement |
| POST /internal/resultats | contenu | résumé `{ requeteId, livreId, chapitre, type, texte }` |
| POST /internal/resultats/audio | contenu | audio en multipart : champs et `fichier` WAV |

Les deux routes `POST /internal/resultats...` sont idempotentes sur `requeteId` : si un
résultat existe déjà pour la demande, elles le renvoient (200) sans en créer un autre ; sinon
elles répondent 201 `{ "resultatId", "mediaId"? }`.
