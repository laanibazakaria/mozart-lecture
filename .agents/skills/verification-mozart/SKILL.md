---
name: verification-mozart
description: Vérifier un jalon de MOZART avant de le dire terminé - commandes, recette, compte rendu
---

# Vérifier avant de dire « terminé »

Ne déclarez jamais une tâche terminée sans avoir exécuté les vérifications ci-dessous et
montré leur résultat. Si une vérification échoue, corrigez la cause : ne la désactivez pas.

## 1. L'application modifiée

```bash
cd apps/<application>
npm run lint
npm run build
npm test
```

Interface web (partie 6) : la passerelle simulée tourne
(`node --env-file-if-exists=.env scripts/passerelle-simulee.mjs`) ; parcourez les pages du
jalon dans le navigateur, au clavier et à 360 px de large.

## 2. Le service démarre

- Infrastructure lancée (`docker compose ps` : postgres, mongo et kafka « healthy »).
- `npm run start:dev`, puis `curl -s http://localhost:<port>/sante/pret` répond 200.
- Lisez les premières lignes du journal : aucune erreur, aucun avertissement ignoré.

## 3. Le comportement du jalon

- Appelez les routes concernées, par la passerelle quand elle existe
  (`curl -i http://localhost:8080/api/v1/...`) : statut, en-têtes, corps.
- Cas d'erreur aussi : corps invalide (400), sans jeton (401), mauvais rôle (403),
  ressource d'un autre (404), au format Problem Details.
- Événements : lisez le topic concerné avec `kafka-console-consumer.sh` (skill
  kafka-evenements-mozart).

## 4. Tout MOZART

```bash
docker compose --profile app up -d --build
docker compose ps
node --env-file-if-exists=.env scripts/recette.mjs
```

La recette doit afficher tous ses critères satisfaits ; sinon, lisez le journal du
service en cause : `docker compose logs --tail 50 <service>`.

## 5. Compte rendu

Terminez chaque jalon par un court compte rendu :

- ce qui a été fait, fichier par fichier ;
- les commandes lancées et leur résultat (copiez la sortie utile) ;
- ce qui reste fragile ou non vérifié ;
- un message de commit au format `<application>: <ce qui change>`.
