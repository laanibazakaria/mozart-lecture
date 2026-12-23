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
- Les 14 routes publiques du contrat (`src/relais/routes.ts`), relayées en flux vers auth,
  catalogue, contenu et requetes. Les routes réservées exigent un jeton d'auth, vérifié avec
  sa clé publique ; le service reçoit `x-utilisateur-id` et `x-utilisateur-role`, pas le jeton.
- Toute autre adresse : 404, au format Problem Details.
- 429 au-delà de `LIMITE_REQUETES_PAR_MINUTE` (300) demandes par minute et par adresse IP,
  `/sante` non compté. Le compteur est en mémoire : il repart de zéro au redémarrage.
- 502 si un service est injoignable ou coupe la connexion, 504 si rien n'avance pendant
  `DELAI_SERVICE_MS` (10 s). Une réponse commencée n'a plus de délai ; si elle casse, la
  connexion est coupée.
