# auth

Service des comptes et des jetons de MOZART Lecture, port 3101. Contrat :
`docs/contrats/api.md`.

```bash
npm ci
cp .env.exemple .env      # puis remplacez chaque « a-changer »
npm run start:dev         # PostgreSQL doit tourner : docker compose up -d
npm run lint
npm run build
npm test                  # sans Docker
```

- `POST /api/v1/auth/inscription` : crée un compte étudiant.
- `POST /api/v1/auth/connexion` : renvoie un jeton JWT RS256, valable une heure.
- `GET /api/v1/auth/moi` : l'utilisateur de l'en-tête `x-utilisateur-id`, posé par la passerelle.
- `GET /.well-known/jwks.json` : clé publique des jetons ; route interne.
- Base arrêtée ou figée : ces routes répondent 503. Une requête SQL est abandonnée après 4,5 s ;
  une inscription en enchaîne deux (transaction, puis annulation) : 9,2 s au plus mesurées.
- `GET /sante/vivant` : 200 tant que le processus tourne.
- `GET /sante/pret` : 200 si PostgreSQL répond, 503 sinon.
