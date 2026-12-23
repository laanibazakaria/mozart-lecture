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

- `GET /sante/vivant` : 200 tant que le processus tourne.
- `GET /sante/pret` : 200 si PostgreSQL répond, 503 sinon.
