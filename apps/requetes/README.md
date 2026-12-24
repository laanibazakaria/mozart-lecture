# requetes

Service des demandes de résumé et d'audio de MOZART Lecture, port 3104. Contrats :
`docs/contrats/api.md` et `docs/contrats/evenements.md`.

```bash
npm ci
cp .env.exemple .env      # puis remplacez « a-changer »
npm run start:dev         # PostgreSQL et Kafka doivent tourner : docker compose up -d
npm run lint
npm run build
npm test                  # sans Docker
```

Routes publiques (par la passerelle, qui pose `x-utilisateur-id` ; sans lui : 401) :

- `POST /api/v1/requetes` : `{ livreId, chapitre, type }`, en-tête facultatif
  `Idempotency-Key` (1 à 200 caractères ASCII visibles). 202 et `Location` pour une
  nouvelle demande ; même clé, même utilisateur : 200 et la demande déjà enregistrée. Le
  livre n'est pas vérifié : un chapitre inexistant fera échouer la demande.
- `GET /api/v1/requetes` : les 50 demandes les plus récentes de l'utilisateur.
- `GET /api/v1/requetes/{id}` : 404 si la demande n'existe pas ou n'est pas la sienne.

Événements :

- `requete.soumise` sur `mozart.requetes.soumises`, clé `requeteId` : écrit dans la table
  `outbox` dans la même transaction que la demande ; le relais publie les messages en
  attente toutes les `OUTBOX_INTERVALLE_MS`, dans l'ordre, puis remplit `publie_le`. Kafka
  injoignable : les messages attendent le passage suivant.
- `requete.statut` sur `mozart.requetes.statuts`, groupe `requetes` : un statut n'est
  appliqué que s'il fait avancer la demande (`en_attente` → `en_cours` → `termine` ou
  `echec`) ; l'offset est validé après le traitement.

Santé : `GET /sante/vivant` (200 tant que le processus tourne) et `GET /sante/pret` (200 si
PostgreSQL répond et si le consommateur Kafka donne signe de vie, 503 sinon).

Données (PostgreSQL `requetes`, par migrations) : `requetes` (index unique
`(utilisateur_id, cle_idempotence)`) et `outbox` (index partiel des messages en attente).
