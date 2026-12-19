# Journal de bord de l'équipe

Une entrée par jalon, écrite au fil du travail, pas après coup. Ce journal fait partie de
l'évaluation : il montre comment vous avez piloté l'agent.

## Équipe
- Responsable produit : Zakaria Laaniba
- Responsable services : Abdesamd
- Responsables qualité : Zakaria Laaniba et Abdesamd
- Agent de code utilisé, et sa version : Claude Code 2.1.353
## Modèle d'entrée

### Jalon F1 · L'accès à l'API et le catalogue (exemple)

- Date et durée : 12 décembre, 50 min.
- Qui pilotait : …
- Prompt : celui de `docs/prompts-jalons.md`, plus la précision « 12 livres par page ».
- Plan de l'agent : accepté après une correction (il voulait appeler la passerelle depuis
  un composant client).
- Ce que l'agent a fait : `lib/api/types.ts`, `lib/api/client.ts`, la page `/`.
- Erreurs repérées et corrections : un champ `couverture` inventé, retiré ; la recherche ne
  gardait pas la page dans l'adresse, corrigé.
- Vérifications lancées et résultat : lint, build ; recherche « PHARE », filtre « en ».
- Ce qui reste fragile : aucun test sur l'état d'erreur.
- Commit : `web: catalogue et accès à l'API`.


## Jalon F0 — Initialisation du frontend et thème MOZART

- Date : 19 décembre 2026
- Durée : à compléter
- Pilote : Zakaria Laaniba
- Reviewer prévu : Abdesamad
- Agent utilisé : Claude Code 2.1.353
- Branche : feat/f0-initialisation

### Objectif

Initialiser l'application Next.js, configurer le thème
MOZART et construire la structure commune de l'interface.

### Pilotage de l'agent

Utilisation du META_PROMPT fourni par le professeur,
suivie de l'analyse des contrats, des Skills et du jalon F0.

Le plan de l'agent a été examiné avant le développement.
Les décisions concernant les versions, le thème sombre,
Sonner et les vérifications ont été validées.

### Travail réalisé

- Initialisation de Next.js, React et TypeScript.
- Configuration de Tailwind CSS et shadcn/ui avec Radix.
- Création du thème MOZART clair et sombre.
- Mise en place de l'en-tête et du pied de page.
- Création de la page d'accueil provisoire.
- Ajout de tests automatisés du thème.

### Difficultés et corrections

- Création du dossier parent apps/ manquant.
- Adaptation du préréglage shadcn à nova avec Radix.
- Suppression de partialPrefetching incompatible
  avec la désactivation de cacheComponents.
- Correction du débordement de navigation à 360 px.
- Correction du style du lien d'évitement au clavier.
- Après le commit, `npm test` échouait sous Windows (0 test réussi) : avec
  `core.autocrlf=true`, Git extrayait `globals.css` en CRLF, et le test cherchait un
  marqueur écrit avec `\n`. Correction : le test normalise les fins de ligne, et un
  `.gitattributes` impose LF dans le dépôt (et pour les scripts `.sh` des conteneurs).
  Les 6 tests réussissent de nouveau.

### Vérifications effectuées

Résultats rapportés par Claude Code :

- npm run lint : réussi.
- npm run build : réussi.
- npm test : 6 tests réussis sur 6.
- Page d'accueil : HTTP 200.
- Vérification responsive à 360 et 1440 px.
- Vérification des thèmes clair et sombre.
- Vérification de la navigation au clavier.

Revue humaine de la configuration, des fichiers
principaux et du rendu visuel en mode sombre.

### Limites restantes

- Page de connexion prévue au jalon F3.
- Tests automatisés limités au thème.
- Absence de route de santé pour le frontend,
  conformément à l'interprétation retenue pour F0.

### Commit prévu

web: initialiser le projet et le thème MOZART
