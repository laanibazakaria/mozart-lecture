# MOZART Lecture : kit de l'atelier

Le point de départ de l'atelier microservices du cours de systèmes distribués : les contrats
de la conception commune, le contexte de l'agent de code, l'infrastructure Docker, une
passerelle simulée et une recette de bout en bout. Le code des applications (`apps/`) reste
à écrire, jalon par jalon, avec votre agent.

## Pour commencer

```bash
node --env-file-if-exists=.env scripts/passerelle-simulee.mjs   # terminal 1
node --env-file-if-exists=.env scripts/recette.mjs              # terminal 2
```

La recette doit afficher 26 critères satisfaits : la passerelle simulée respecte déjà le
contrat. Votre système devra faire de même.

Pour remplir le catalogue avec des livres du domaine public (Project Gutenberg et
Wikisource), voir `docs/import-livres.md` :

```bash
node --env-file-if-exists=.env scripts/importer-livres.mjs gutenberg --langue fr --nombre 5
```

## À lire

- `docs/PRD.md` : le besoin, les exigences, la pile et les jalons.
- `docs/contrats/api.md` et `docs/contrats/evenements.md` : les contrats.
- `AGENTS.md` : les règles du projet, pour vous comme pour l'agent.
- `docs/META_PROMPT.md` et `docs/prompts-jalons.md` : les prompts.
- `docs/journal.md` : le journal de bord de l'équipe, à tenir à chaque jalon.

## Prérequis

Docker avec Compose 2.20 ou plus récent, Node.js 26 LTS (22.9 au minimum pour les seuls
scripts), Git, et l'agent de code retenu par votre enseignant. Les secrets vont dans `.env`,
copié de `.env.exemple`, et ne sont jamais versionnés.
