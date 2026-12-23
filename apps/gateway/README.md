# gateway

Passerelle d'API de MOZART Lecture, port 8080 : seule entrée vers les services. Contrat :
`docs/contrats/api.md`.

```bash
npm ci
npm run start:dev         # .env facultatif : voir .env.exemple
npm run lint
npm run build
npm test                  # sans Docker ni service lancé
```

La passerelle simulée (`scripts/passerelle-simulee.mjs`) utilise le même port : une seule des
deux à la fois.

- `GET /sante/vivant` : 200 tant que le processus tourne.
- `GET /sante/pret` : 200 si auth publie sa clé publique (JWKS), 503 sinon.
- Toute autre adresse : 404, au format Problem Details.
