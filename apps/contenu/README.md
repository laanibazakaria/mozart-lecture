# contenu

Service des textes, des résultats et de l'audio de MOZART Lecture, port 3103. Contrats :
`docs/contrats/api.md` et `docs/contrats/evenements.md`.

```bash
npm ci
cp .env.exemple .env      # puis remplacez « a-changer »
npm run start:dev         # MongoDB et Kafka doivent tourner : docker compose up -d
npm run lint
npm run build
npm test                  # sans Docker
```

Routes publiques (par la passerelle, qui pose `x-utilisateur-id` et `x-utilisateur-role`) :

- `PUT /api/v1/livres/{id}/contenu` : enseignant ; fichier texte UTF-8 de 2 Mo au plus, champ
  `fichier`. Découpe en chapitres, remplace l'import précédent, publie `contenu.importe`
  (clé `livreId`), puis répond 202. Kafka injoignable : 503, le texte est gardé et l'import
  peut être refait.
- `GET /api/v1/livres/{id}/chapitres` : public ; `[]` pour un livre inconnu.
- `GET /api/v1/livres/{id}/chapitres/{numero}` : connecté.
- `GET /api/v1/resultats/{resultatId}` : connecté.
- `GET /api/v1/medias/{mediaId}` : connecté ; flux `audio/wav`, plages d'octets (206, 416).

Routes internes (réseau Docker seulement, pour traitement) :

- `GET /internal/livres/{id}/chapitres/{numero}`.
- `POST /internal/resultats` : résumé en JSON
  `{ requeteId, livreId, chapitre, type: "RESUME", texte }`.
- `POST /internal/resultats/audio` : multipart, champs `requeteId`, `livreId`, `chapitre`,
  `type` (`AUDIO`) et `fichier` WAV (32 Mo au plus).
- Les deux sont idempotentes sur `requeteId` : 201 `{ resultatId, mediaId? }` pour un nouveau
  résultat, 200 avec le même corps si la demande en avait déjà un.

Santé : `GET /sante/vivant` (200 tant que le processus tourne) et `GET /sante/pret` (200 si
MongoDB répond et si le topic `mozart.contenu.importe` existe sur Kafka, 503 sinon).

Données (MongoDB `contenu`) : `chapitres` (index unique `{ livreId, numero }`), `resultats`
(index unique `requeteId`) et le seau GridFS `audios`.
