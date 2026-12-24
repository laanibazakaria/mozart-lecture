# traitement

Résumés et versions audio de MOZART Lecture, produits en arrière-plan. Le port 3105 ne sert
qu'aux sondes de santé. Contrats : `docs/contrats/api.md` et `docs/contrats/evenements.md`.

État : jalon B6 en cours, base du service seulement (configuration, journaux, santé).

```bash
npm ci
npm run start:dev         # .env facultatif : voir .env.exemple
npm run lint
npm run build
npm test                  # sans Docker, sans espeak-ng, sans autre service
```

Santé : `GET /sante/vivant` (200 tant que le processus tourne) et `GET /sante/pret` (200 si
contenu est prêt, 503 sinon).
