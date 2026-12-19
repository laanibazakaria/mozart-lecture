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
