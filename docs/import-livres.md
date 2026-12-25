# Import automatique de livres du domaine public

`scripts/importer-livres.mjs` enrichit le catalogue de MOZART avec des livres libres de
droits, récupérés sur deux sources :

| Source | Ce que le script lit | Comment |
|---|---|---|
| Project Gutenberg | le catalogue, puis le texte brut | API Gutendex (JSON) ou catalogue hors ligne (CSV), texte sur un miroir officiel |
| Wikisource | les pages HTML de l'œuvre et de ses chapitres | scraping du HTML rendu par l'API MediaWiki |

Chaque livre est nettoyé, découpé en chapitres (lignes `## `), puis importé par l'API
publique, comme le ferait un enseignant : `POST /api/v1/livres`, puis
`PUT /api/v1/livres/{id}/contenu`. Le script ne touche à aucun service et ne change aucun
contrat : il n'est qu'un client de la passerelle.

## Utilisation

Depuis la racine du dépôt, avec MOZART (ou la passerelle simulée) sur le port 8080 :

```bash
# Gutenberg : les 5 livres en français les plus téléchargés
node --env-file-if-exists=.env scripts/importer-livres.mjs gutenberg --langue fr --nombre 5
# Gutenberg : des livres précis, ou une recherche, ou un sujet
node --env-file-if-exists=.env scripts/importer-livres.mjs gutenberg --ids 4650,62215
node --env-file-if-exists=.env scripts/importer-livres.mjs gutenberg --recherche "verne" --nombre 3
# Wikisource : des titres de pages, ou une catégorie
node --env-file-if-exists=.env scripts/importer-livres.mjs wikisource "Le Tour du monde en quatre-vingts jours"
node --env-file-if-exists=.env scripts/importer-livres.mjs wikisource --categorie "Contes et Nouvelles de Maupassant" --nombre 3
# Essai : rien n'est importé, les fichiers prêts à importer sont écrits dans un dossier
node scripts/importer-livres.mjs wikisource "Candide" --essai --sortie ./livres-essai
```

`--aide` donne toutes les options. Variables : `MOZART_URL` (défaut `http://localhost:8080`),
`ENSEIGNANT_EMAIL` et `ENSEIGNANT_MOT_DE_PASSE` (celles de `.env`, ou les valeurs de la
passerelle simulée), et, au besoin, `GUTENDEX_URL` et `GUTENBERG_MIROIR`.

Code de sortie : 0 si tous les livres sont importés ou déjà présents, 1 sinon.

## Les règles des sites

- **Gutenberg.** Le site `www.gutenberg.org` est réservé aux humains et bloque les robots
  ([politique d'accès des robots](https://www.gutenberg.org/policy/robot_access.html)). Le
  script n'y va donc jamais. Il prend le catalogue sur Gutendex ou, si Gutendex ne répond
  pas, dans le catalogue hors ligne `pg_catalog.csv`, que Gutenberg verse au domaine public.
  Ce catalogue est gardé un jour dans le dossier temporaire. Le texte vient du miroir
  officiel `gutenberg.pglaf.org`, avec 2 secondes d'attente entre deux livres. L'en-tête et
  la licence de Gutenberg sont retirés du texte.
- **Wikisource.** Wikimedia accepte les robots qui s'identifient (en-tête `User-Agent`) et
  vont doucement. Le script fait une requête à la fois, attend 1 seconde entre deux, et
  passe `maxlag=5` pour céder la place quand les serveurs sont chargés.
- Les deux sources renvoient un 429 ou un 5xx quand elles sont occupées : le script attend
  le délai de `Retry-After`, puis réessaie (3 tentatives au plus).

## Comment le texte est découpé

- **Gutenberg** (texte brut) : un chapitre commence par un bloc court précédé d'une ligne
  vide, qui commence par `CHAPITRE I`, `I`, `IV. Titre`, `LIVRE PREMIER`, `PRÉFACE`,
  `ÉPILOGUE`... Un numéro seul reçoit son sous-titre (« I. EST-CE LE FANTÔME? »). Les entrées
  du sommaire, presque vides, sont écartées, et « M. Faure » ou « MDCCCXXIX » ne passent pas
  pour des chapitres. Les lignes coupées à 70 colonnes sont remises en paragraphes ; les
  vers gardent leurs retours à la ligne.
- **Wikisource** (HTML) : les chapitres sont les sous-pages du sommaire, dans l'ordre de la
  page. Le script descend dans les tomes, sur trois niveaux au plus. Il retire du HTML ce
  que Wikisource n'exporte pas (`ws-noexport` : bandeaux, navigation), les numéros de page,
  les appels et listes de notes, les images. L'auteur, l'année et l'éditeur viennent des
  données `ws-data` de la page. Un texte sur une seule page est découpé par ses intertitres.
- Un texte sans chapitres repérables est découpé en parties d'environ 3 000 mots, pour que
  résumés et audio restent possibles chapitre par chapitre.
- Un livre de plus de 2 Mo (limite du contrat) ou de moins de 500 mots (page d'homonymie)
  est écarté. Un livre déjà disponible, de même titre et de même auteur, est ignoré, même
  s'il vient de l'autre source.

## Tests

```bash
node --test scripts/import-livres/import-livres.test.mjs
```

Les tests portent sur les fonctions pures (découpage, HTML, CSV, fichier conforme au
contrat d'import) et n'ont pas besoin du réseau.
