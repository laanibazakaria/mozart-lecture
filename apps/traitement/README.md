# traitement

Résumés et versions audio de MOZART Lecture, produits en arrière-plan. Le port 3105 ne sert
qu'aux sondes de santé. Contrats : `docs/contrats/api.md` et `docs/contrats/evenements.md`.

Une demande à la fois par instance : pour aller plus vite, lancez d'autres instances (6 au plus,
une par partition).

```bash
npm ci
npm run start:dev         # contenu et Kafka doivent tourner ; .env facultatif : voir .env.exemple
npm run lint
npm run build
npm test                  # sans Docker, sans espeak-ng, sans autre service
```

Santé : `GET /sante/vivant` (200 tant que le processus tourne) et `GET /sante/pret` (200 si
contenu est prêt et si le consommateur Kafka travaille, 503 sinon).

Événements :

- `requete.soumise` sur `mozart.requetes.soumises`, groupe `traitement` : l'offset n'est validé
  qu'après la publication du statut final ; un message peut donc être relu. contenu garde un
  seul résultat par demande.
- `requete.statut` sur `mozart.requetes.statuts`, clé `requeteId` : `en_cours`, puis `termine`
  ou `echec`.

Résumé : un tiers des phrases, celles dont les mots sont les plus fréquents (`src/resume/`).
Audio : `espeak-ng`, qui doit être installé ; sans lui, une demande d'audio finit en `echec` et
les résumés fonctionnent. Une panne passagère, de contenu ou de la machine pendant la synthèse, est
reprise après 1, 2 et 4 s.
