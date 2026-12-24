# catalogue

Service des fiches de livres de MOZART Lecture, port 3102. Contrats :
`docs/contrats/api.md` et `docs/contrats/evenements.md`.

```bash
npm ci
cp .env.exemple .env      # puis remplacez « a-changer »
npm run start:dev         # PostgreSQL doit tourner : docker compose up -d
npm run lint
npm run build
npm test                  # sans Docker
```

- `GET /api/v1/livres` : livres disponibles, triés par titre ; `q`, `langue`, `page`, `taille`.
- `GET /api/v1/livres/{id}` : la fiche d'un livre, brouillon compris.
- `POST /api/v1/livres` : crée une fiche en brouillon ; réservé au rôle `enseignant` de
  l'en-tête `x-utilisateur-role`, posé par la passerelle.
- `GET /sante/vivant` : 200 tant que le processus tourne.
- `GET /sante/pret` : 200 si PostgreSQL répond, 503 sinon.
