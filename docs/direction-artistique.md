# Direction artistique de MOZART Lecture

Charte de l'interface web (`apps/web`), posée en F1 ; une règle ne change qu'avec l'équipe.

## 0. Direction « Atelier » (décembre 2026)

Choisie parmi trois maquettes (Revue, Atelier, Nuit de lecture) : une interface
d'application, plus que de livre. **Elle prime sur les sections 1, 2 et 5** et sur la carte
du catalogue ; le reste de la charte (couleurs imposées, contrastes, couvertures, lecteur,
états, ton, mouvement) tient toujours. Déjà passés : thème, barre latérale, catalogue, fiche,
lecteur, demandes, états, connexion, inscription et espace enseignant : toute l'interface.

- **Polices** : Inter pour l'interface, Space Grotesk (600) pour les titres et la marque.
  Newsreader reste la police **des livres** : texte de lecture et couvertures générées.
- **Surfaces** (clair) : fond `#F3F6F6`, cartes blanches au bord `#DCE4E5`, ombre
  `#E6ECED`, encre douce `#4A5F65` (5,6:1 au moins). Rayon de base 10 px ; cartes 14 px ;
  pastilles en rond complet. Le sombre garde « la lecture du soir ».
- **Barre latérale** (`components/barre-laterale.tsx`) : remplace l'en-tête, le signet et le
  menu déroulant du compte. Dès 1 024 px, une colonne pétrole de 240 px, collée, haute de
  l'écran ; en dessous, un bandeau en haut de page dont les liens passent à la ligne. Liens
  de 44 px avec icône ; **lien actif** : fond `#EAF2F2`, graisse forte, trait orange à
  gauche, `aria-current` (« page », ou « true » pour la section). En bas, le compte : la
  pastille d'initiales, le nom, le rôle, et « Se déconnecter » (un bouton de formulaire).
  Visiteur : « Connexion » et « Inscription ».
- **Marque** : « **mozart** lecture » en Space Grotesk, sans signet ni orange.
- **Catalogue** : titre à 2 rem ; recherche avec loupe ; langue en **pastilles** (active :
  fond pétrole plein, graisse forte, `aria-current`). Carte : blanche, la couverture sur
  l'ombre, titre (lien qui couvre la carte), auteur · année, étiquettes langue et chapitres
  sur l'accent. Grille de 2, 3 (640 px) puis 4 colonnes (1 280 px).
- **Pied de page** : un filet fin, puis le colophon.
- **Fiche** (prime sur la section 12 pour la fiche) : retour « ‹ Catalogue » ; la couverture
  sur un panneau d'ombre aux coins de 14 px (collé dès 1 024 px, colonne de 17 rem) ; titre
  en Space Grotesk (28, 36 puis 48 px), auteur en Inter ; les métadonnées en **tuiles**
  (étiquette 12 px, valeur en demi-gras), autant que la largeur en tient, 7,5 rem au moins ;
  le résumé et la table des matières en **cartes**. Table : numéro en pastille sur l'accent,
  titre en Inter, durée et chevron ; toute la ligne est le lien, survol sur l'accent.
- **Lecteur** : la **feuille** (`.lecteur`) sur le papier de lecture `--papier-lecture`
  (`#FDFBF6` en clair ; la carte en sombre), bord fin, coins de 16 px. Le texte reste en
  Newsreader, à 7:1 au moins sur la feuille (testé), à la même mesure (65 à 70 signes) :
  la largeur de page compte le rembourrage. Au-dessus, le repère : « ‹ titre du livre » et
  la pastille « Chapitre n sur N ». Dessous, le précédent et le suivant en deux cartes de
  même poids.
- **Demandes** (prime sur la section 14 pour la forme ; le sens des statuts ne change pas) :
  le registre est une carte blanche, une ligne par demande ; la demande qu'on vient
  d'envoyer prend l'accent en fond, avec le trait d'encre à gauche. Le résumé est sur le
  papier de lecture (Newsreader), l'audio sur l'ombre. **Badges** : des pastilles (rond
  complet), toujours avec leur mot, mêmes couleurs (filet, orange plein « en cours »,
  pétrole plein « terminée », filet rouge « échec »). Boutons « Résumer » et « Écouter »
  avec une icône (`FileText`, `Headphones`), coins de 10 px.
- **États** (`components/etat.tsx`, partagé) : une carte blanche au lieu du filet d'encre.
- **Connexion et inscription** (prime sur la section 13 pour la forme) : une carte blanche
  de 28 rem, centrée ; titre (26 puis 30 px), phrase, filet fin, champs ; le bouton d'envoi
  prend toute la largeur de la carte. « Pas encore de compte ? » sous la carte, centré.
  Champs et boutons d'envoi, partout : coins de 10 px. L'aide du nom dit « la navigation
  du site », puisqu'il n'y a plus d'en-tête.
- **Espace enseignant** (prime sur la section 15 pour la forme) : repère « ‹ retour » et
  pastille « Étape n sur 2 » (accent) ; titre 28 puis 32 px. Étape 1 : le formulaire dans
  une carte blanche. Étape 2 : la couverture sur le panneau d'ombre (12 rem à 1 024 px),
  le titre en Space Grotesk, l'auteur en Inter, les métadonnées en tuiles comme la fiche
  publique, le résumé en carte ; « Le texte » dans une carte, le rappel du format sur
  l'ombre, son extrait sur le papier de lecture. Zone de dépôt et avis aux coins de 12 px.

## 1. Intention : « papier, encre et signet »

Le livre est un objet, et l'interface le traite comme tel : les filets, les marges, les
couvertures et le signet structurent la page au lieu de la décorer. En clair, un papier
chaud et une encre pétrole ; en sombre, « la lecture du soir » : une nuit d'encre et un
texte couleur de papier sous la lampe. L'orange est le ruban du marque-page : il dit
**où l'on est** et, depuis F4, **ce qui est en cours** (le badge « En cours » d'une
demande, section 14), et rien d'autre.

À éviter : sur-titres, icônes cerclées, pointillés, dégradés et ombres décoratives, shadcn brut.

## 2. Typographie

| Usage | Police | Réglages |
|---|---|---|
| Titres, marque, couvertures, texte de lecture (F2) | Newsreader | variable `opsz` 6 à 72, `wght` ; graisse 500 pour les titres ; italique pour « Lecture » et les auteurs |
| Interface : liens, champs, boutons, métadonnées | Instrument Sans | variable `wdth`, `wght` ; 16 px, interligne 1,6 |

- Polices auto-hébergées (`next/font/google`, `latin` et `latin-ext`) ; aucune autre.
- Titres : `text-wrap: balance` ; paragraphes : `text-wrap: pretty`.
- **Capitales espacées** (utilitaire `capitales` : 12 px, 0,08 em) : réservées aux
  métadonnées (année, langue, folio). Jamais en sur-titre, jamais pour un titre.
- **Typographie française, à l'affichage seulement** (`lib/typographie.ts`) :
  `typographier()` pose l'apostrophe ’, une espace fine insécable avant ; : ! ? et des
  espaces insécables dans les guillemets « ». Un texte qui n'est pas en français ne reçoit
  que `apostrophes()`. Les données envoyées à la passerelle ne sont jamais transformées.

## 3. Couleurs

Jetons dans `app/globals.css`, en OKLCH ; contrastes vérifiés par `tests/theme.test.mjs`.

| Rôle (variable) | Clair | Sombre |
|---|---|---|
| papier (`--background`) | `oklch(0.972 0.013 84)` | `oklch(0.18 0.022 228)` |
| feuille (`--card`) | `oklch(0.988 0.007 84)` | `oklch(0.22 0.026 226)` |
| ombre (`--muted`) | `oklch(0.94 0.017 82)` | `oklch(0.255 0.028 224)` |
| encre (`--foreground`) | `oklch(0.235 0.032 220)` | `oklch(0.925 0.02 82)` |
| encre douce (`--muted-foreground`) | `oklch(0.455 0.03 220)` | `oklch(0.76 0.025 80)` |
| `--primary` | **#0E3B43**, imposé | `oklch(0.81 0.075 200)`, adapté |
| `--ring` (focus) | **#1F7A8C**, imposé | `oklch(0.76 0.1 205)` |
| `--accent` | **#EAF2F2**, imposé | `oklch(0.285 0.035 215)` |
| `--mise-en-avant` (signet) | **#E8743B**, imposé | `oklch(0.74 0.15 50)` |
| `--mise-en-avant-texte` | `oklch(0.525 0.15 40)` | `oklch(0.76 0.14 52)` |
| filet (`--border`) | `oklch(0.885 0.018 80)` | `oklch(0.32 0.03 222)` |
| bord de champ (`--input`) | `oklch(0.6 0.022 220)` | `oklch(0.52 0.03 222)` |
| encre de lecture (`--lecture-encre`) | `oklch(0.27 0.03 220)`, 13,8:1 | `oklch(0.86 0.02 82)`, 12,3:1 |

- Les quatre couleurs imposées gardent **exactement** leur valeur en clair (le test le
  vérifie). En sombre, toutes quatre gardent leur rôle mais s'adaptent à la nuit :
  `--primary` devient un sarcelle clair, car le pétrole imposé y serait illisible (1,5:1) ;
  `--ring` s'éclaircit, `--accent` devient un pétrole profond, l'orange s'éclaircit.
- Texte : 4,5:1 au moins sur son fond ; focus, bords de champ, icônes : 3:1 au moins.
  Texte de lecture (le lecteur) : **7:1 au moins**, dans les deux thèmes (testé) ; en
  sombre, un papier moins éclatant que l'encre de l'interface, contre le halo des lettres.
- **Orange** : la position courante (signet, élément actif, recherche en cours), **ce qui est
  en cours** (badge « En cours » d'une demande, F4 : le skill du professeur réserve
  `--mise-en-avant` aux « badges, statuts », et il prime) et, au survol, l'élément pointé ;
  jamais un décor. En plein, il porte un texte d'encre très sombre
  (`--mise-en-avant-foreground`, 4,5:1 au moins, testé), jamais de texte orange sur le papier. À 2,8:1 sur le papier en clair, il ne porte jamais seul
  une information (l'actif a aussi l'encre pleine, une graisse plus forte et `aria-current`) ;
  texte : `--mise-en-avant-texte`, 5,3:1 en clair.
- **Focus** : contour sarcelle plein de 2 px, décalé de 2 px, jamais atténué. Le sarcelle
  ne colore jamais un texte courant.

## 4. Espace, grille, formes

- Pas de 4 px : 4, 8, 12, 16, 24, 32, 48, 64, 96. Contenu de 72 rem au plus
  (`max-w-6xl`), marges latérales de 16 px (mobile), 24 px (≥ 640), 32 px (≥ 1 024).
- Rayons : 2 à 4 px (livre), 6 px (contrôle), 8 px (panneau) ; pas de pastille pour un contenu.
- Seules les couvertures ont une ombre ; les séparations sont des filets. Aucun défilement
  horizontal de 320 à 1 440 px.

## 5. Marque, en-tête, pied de page

- Marque : « MOZART » en Newsreader demi-gras, « *Lecture* » en italique, encre douce.
- **Signet** (`components/marque.tsx`) : ruban orange, plus de trois fois plus haut que large
  (10 × 34 px en mobile, 12 × 40 px au-dessus), queue fendue en V. Il pend du double filet,
  sous le « M ». Il marque la position courante (section 3). Décoratif (`aria-hidden`).
- En-tête : sur le papier, puis un double filet (2 px d'encre, 3 px d'air, 1 px fin).
  **Sous 640 px, la navigation passe sur une seconde ligne**, alignée sur la marge du
  contenu, plutôt que d'être comprimée. Cibles tactiles de 44 px de haut en mobile.
- **Lien actif** : la page courante (`aria-current="page"`) et la **section courante**
  (`aria-current="true"`) ont le même repère : encre pleine, graisse plus forte, trait
  orange. « Catalogue » est la section courante sur `/livres/*` (fiche et lecteur) ;
  « Connexion », sur `/inscription` (F3). Connecté, « Connexion » cède la place au nom et à
  son menu (section 13).
- **Sous 640 px**, l'en-tête de page se compacte (titre à 2 rem, description masquée, espaces
  resserrés) : la première couverture paraît au premier écran. Le `label` du champ reste.
- Pied de page : un colophon, avec le double filet inversé.
- Icône (`app/icon.svg`) : page pétrole, marque-page orange large depuis le bord haut, sans
  filet (qui la faisait lire comme un « T » à 16 px), liseré clair pour les onglets sombres.

## 6. Couvertures générées

Le contrat ne fournit aucune image : chaque livre reçoit une couverture calculée à partir de
son titre et de son auteur (`lib/couverture.ts`, `components/couverture-livre.tsx`).

- **Déterministe** : empreinte FNV-1a brassée (fmix32) de `titre|auteur` (NFC), pas de l'`id`
  que la passerelle simulée recrée. Toile et composition viennent de ses deux moitiés : elles
  sont indépendantes, et les trois livres de démonstration diffèrent (testé).
- **Toiles** (`--toile-*`), une famille issue de la palette, qui varie par la valeur plutôt
  que par la teinte. Elles ne changent pas en sombre : un livre reste le même objet.

  | Toile | Valeur | Texte |
  |---|---|---|
  | encre | `oklch(0.19 0.03 228)` | dorure, 13,6:1 |
  | pétrole | `oklch(0.3 0.05 212)` | dorure, 9,9:1 |
  | ardoise | `oklch(0.4 0.03 238)` | dorure, 6,8:1 |
  | sarcelle | `oklch(0.485 0.075 210)` | dorure, **4,6:1 : plafond**, ne pas l'éclaircir |
  | rouille (dérivée de l'orange) | `oklch(0.42 0.085 45)` | dorure, 6,5:1 |
  | vélin | `oklch(0.915 0.025 82)` | encre, 12,9:1 ; bandeau sable `oklch(0.8 0.045 68)`, 8,8:1 |

  Poids : 3 pour encre, pétrole, ardoise, rouille ; 2 pour sarcelle et vélin. Dorure : `oklch(0.9 0.045 85)`. Deux toiles sombres voisines ont **0,08 d'écart de
  valeur au moins** (testé). Toute nouvelle toile passe par les tests de contraste.
- **Compositions** : filets, cadre, bandeau, lettrine, pondérées 3, 3, 2 et 3 : le bandeau,
  la plus chargée, dominait un catalogue de 33 livres à poids égaux. Trois tailles de titre,
  selon sa longueur et celle de son mot le plus long (« Middlemarch » n'est jamais coupé).
- **Contenu** : le titre et l'auteur, en pleine couleur, sans opacité (testé). Ni année
  ni langue (illisibles à cette taille) : la carte les affiche. Aucune donnée inventée.
- **En sombre** : un liseré clair de 1 px, sans quoi la toile encre se fond dans la nuit.
- **Accessibilité** : la couverture est `aria-hidden` ; le titre lisible est dans la carte.
  Attribut `lang` du livre, pour la césure.

## 7. Composants et états

- Composants shadcn de `components/ui` : personnalisés par les jetons et composés, jamais
  réécrits. Règle commune de focus (`globals.css`, `[data-slot]:focus-visible`) : le contour
  plein de la section 3 remplace leur anneau atténué `ring-ring/50`.
- Chaque page a ses quatre états : chargement (squelette de la forme finale), vide, erreur,
  données. Un état vide dit pourquoi il est vide, et propose une suite quand une action existe
  vraiment (par exemple, élargir une recherche) ; une erreur dit ce qui se passe, sans pile
  d'appels, avec une référence (`x-request-id`) et un moyen de réessayer.
- Un état s'ouvre par un filet d'encre, un titre et une phrase (`components/etat.tsx`,
  partagé par le catalogue, la fiche et le lecteur ; titre `h1` quand l'état tient lieu de
  page, `h2` sinon).
- Catalogue : « Aucun résultat »
  nomme les critères et offre des sorties ; l'erreur a un titre par nature (injoignable,
  délai…). L'imprévu a ses `error.tsx` (section 16).
- Carte : titre, auteur, puis « année · langue » et « n chapitres » sur deux lignes, jamais
  de séparateur en fin de ligne.

## 8. Ton des textes

- Vouvoiement, phrases courtes, français accentué ; ni « Oups », ni « ! », ni jargon.
- Exemple : « Le service ne répond pas pour le moment. Réessayez dans un instant. »

## 9. Mouvement

- 150 à 200 ms, en sortie douce, pour un changement d'état seulement ; aucune entrée gratuite.
- `<ViewTransition>` (React 19.3) : fondu, jamais de glissement. Le squelette sort en 150 ms,
  les résultats entrent en 200 ms après 100 ms. D'un chapitre à l'autre (liens précédent et
  suivant, type de transition `chapitre`), le même fondu enchaîné ; aucun autre lien ne
  l'emploie.
- `prefers-reduced-motion: reduce` : aucune animation ni transition (`globals.css`).

## 10. Liste de contrôle avant de dire « terminé »

- [ ] Captures en clair et en sombre à 320 (ou 360), 768 et 1 440 px, puis autocritique.
- [ ] Parcours complet au clavier ; focus visible partout ; un `label` par champ.
- [ ] `npm test` : contrastes et couleurs imposées toujours vérifiés.
- [ ] Textes passés par `typographier()` ; aucun orange portant seul une information.
- [ ] Contrastes calculés dans le DOM du build, en clair et en sombre ; identifiants uniques ;
  aucun défilement horizontal de 320 à 1 440 px ; cibles de 24 px au moins (F6, section 16).

## 11. Points ouverts

- Toiles : l'amas de sarcelles (7 sur 12) est résolu ; deux voisins peuvent encore se
  ressembler. Gardé ouvert (F6) : c'est le hasard de l'empreinte du titre ; l'écarter
  demanderait de connaître les voisins, donc une donnée que la couverture n'a pas.
- Lecteur : la césure n'a pas pu être vue sur les captures, faites par un Chrome sans
  profil, donc sans dictionnaires de césure ; à vérifier dans un navigateur ordinaire (test
  manuel de F6).
- Fermé en F6 : les guillemets droits d'un texte anglais sont redressés (section 16).

## 12. La fiche et le lecteur (F2)

### Fiche d'un livre : une page de titre d'édition

- **Composition** (`.fiche`, `globals.css`) : à partir de 1 024 px, la grande couverture
  (18 rem) à gauche, qui reste en vue pendant le défilement (`position: sticky`, à 32 px
  du haut ; l'en-tête n'est pas fixe) pour ne pas laisser la colonne vide face à une longue
  table des matières ; à droite, une colonne de 42 rem au plus :
  titre, colophon, entrée dans la lecture, résumé, table des matières. Sous 1 024 px, la
  couverture (6,5 rem, puis 10 rem dès 640 px) et le titre partagent la première ligne,
  pour que « Commencer la lecture » paraisse au premier écran à 360 px.
- **Titre** : Newsreader 500, 1,75 rem en mobile, jusqu'à 3,75 rem ; auteur en italique,
  encre douce. `lang` du livre et césure sur le titre, l'auteur et le résumé.
- **Colophon** : une liste de définitions entre deux filets fins ; terme en capitales,
  valeur en Instrument Sans. Année (omise si inconnue), langue, chapitres, longueur, durée.
  Aucune unité qui répète l'étiquette (« Chapitres : 12 ») ; « mots » et « min » sont des
  unités et restent (« 2 310 mots », « environ 12 min »).
- **Durée de lecture** : hypothèse de **200 mots par minute** (`MOTS_PAR_MINUTE`,
  `lib/livre.ts`), une vitesse prudente pour un texte littéraire lu avec attention ;
  arrondie à la minute supérieure, « moins d'une minute » sous 200 mots, aucune pour un
  texte vide. L'hypothèse est écrite ici et dans le code, pas sur la page. Dans la table
  des matières, forme courte : « 1 min » au moins.
- **Entrée dans la lecture** : un seul bouton pétrole, « Commencer la lecture », vers le
  premier chapitre ; absent tant qu'aucun chapitre n'est disponible.
- **Résumé** : Newsreader, 1,125 à 1,1875 rem, 38 rem de large au plus. Sans résumé, la
  section disparaît : rien n'est inventé, rien n'annonce une absence.
- **Table des matières** : une liste ordonnée qui s'ouvre sur le filet d'encre des états ;
  une ligne par chapitre, séparée par un filet fin : numéro (encre douce, chiffres
  tabulaires), titre en Newsreader, durée à droite. **Pas de points de conduite**
  (section 1). Toute la ligne est le lien, 48 px de haut au moins ; au survol, le titre se
  souligne en orange, comme une carte. Un lecteur d'écran entend « Chapitre 1 : titre,
  lecture : 2 min ».
- **États** : livre inconnu, mal formé ou brouillon (EF-07 ; le brouillon se voit dans
  l'espace enseignant, section 15) → la page
  « Ce livre est introuvable », en vrai 404. Fiche injoignable → l'état tient lieu de page,
  avec la référence. Chapitres injoignables → la fiche reste, l'état remplace la table.
  Aucun chapitre → une phrase sous le titre de la table. Chargement (F6) : le layout du
  livre juge l'introuvable (vrai 404), puis le `loading.tsx` montre la fiche en squelette
  (section 16) ; la table et le bouton arrivent ensuite dans un `Suspense`.

### Lecteur : une page de livre

- **Composition** (`.lecteur-page`, `globals.css`) : une seule colonne, centrée, sans
  autre élément à côté, à 2,5 rem de l'en-tête en mobile comme le catalogue (la queue du
  signet ne touche pas le repère : 12 px d'air à 360 px). En haut, le **repère** : à gauche, le titre du livre en italique,
  lien vers la fiche ; à droite, le folio « Chapitre 3 sur 12 » en capitales. Puis
  l'**ouverture du chapitre**, après un grand blanc (2,5 rem en mobile, 5 rem à 1 024 px) :
  le titre en Newsreader 500 (2 rem, puis 2,75 et 3,25 rem), sans sur-titre ; un lecteur
  d'écran entend « Chapitre 3 : titre ». Dessous, la durée et la longueur (« environ
  3 min · 535 mots »), en Instrument Sans, encre douce.
- **Texte** : Newsreader, encre de lecture (`--lecture-encre`, 7:1 au moins) ; 18 px
  (interligne 1,65) en mobile, 19 px (1,7) dès 640 px, 21 px (1,7) dès 1 024 px. Chiffres
  elzéviriens. **Fer à gauche, jamais justifié**, `text-wrap: pretty` ; césure
  (`hyphens: auto`, mots de 7 lettres au moins, 3 de chaque côté) selon le `lang` du livre,
  posé sur l'`<article>` ; les textes d'interface qu'il contient portent `lang="fr"`.
- **Mesure** : 31,75 rem de texte dès 640 px, 35,5 rem dès 1 024 px, pour **65 à 70 signes
  par ligne**. Mesurée par script (lignes pleines, hors dernière ligne d'un paragraphe et
  hors lettrine) sur un chapitre français : médiane 67, moyenne 66,9 à 1 440 px ; 45 en
  mobile (360 px). Une langue aux mots plus larges en donne un peu moins
  (64 pour l'anglais d'essai).
- **Paragraphes** (`lib/lecture.ts`, testé) : une ligne vide sépare deux paragraphes ; un
  simple retour à la ligne, coupure de l'édition d'origine, devient une espace.
  **Paragraphes aérés** (exigence du sujet) : un blanc de 0,9 em les sépare, **sans
  alinéa**. Le texte passe par `composerSelonLangue()`, à l'affichage seulement.
- **Lettrine** : au premier paragraphe seulement, sur deux lignes, en encre, graisse 500,
  là où `initial-letter` est pris en charge ; ailleurs, rien (pas de repli flottant).
  Seulement si le paragraphe commence par une lettre (pas par un tiret de dialogue ni par
  un guillemet) et compte 160 signes au moins : sur une ligne seule, elle laisserait un trou.
- **Progression** : un fil orange de 3 px en haut de la fenêtre, le signet de la position
  courante (section 3). CSS seul (`animation-timeline: scroll(root)`), lié au défilement de
  la page : plein en bas de page, absent quand la page ne défile pas. Une chronologie liée
  au seul texte a été écartée : sur un chapitre court, elle se remplissait à rebours.
  `aria-hidden` ; absent sans prise en charge et en mouvement réduit.
- **Fin de chapitre** : sous le filet d'encre, « ← Chapitre précédent » à gauche et
  « Chapitre suivant → » à droite, **de même poids** (un seul composant : libellé en
  Instrument Sans 500, 14 px, encre douce ; titre du chapitre voisin en Newsreader
  1,25 rem, souligné d'orange au survol) ; seuls la flèche et l'alignement changent.
  Chaque bloc fait **64 px de haut au moins** (94 px mesurés) ; `rel="prev"` et
  `rel="next"`, fondu enchaîné (section 9). Un filet vertical ne sépare que deux liens. Au dernier chapitre,
  « *Fin du livre* », en italique, et « Revenir à la fiche ».
- **États** : sans cookie de session, `proxy.ts` renvoie vers `/connexion?suivant=…` avant
  la page (F3). Avec un cookie que la passerelle refuse (401 : jeton expiré, clé
  renouvelée), l'ouverture du chapitre reste et le texte laisse place à « Connectez-vous
  pour lire ce chapitre », avec « Se connecter » (vers `/connexion?suivant=…`) et
  « Revenir à la fiche » ; ni redirection, ni barre, ni navigation de fin. Livre inconnu, mal formé ou brouillon, numéro mal formé
  (`abc`, `0`, `01`) ou absent de la table → « Ce chapitre est introuvable », en vrai 404.
  Livre ou table injoignables → l'état tient lieu de page (h1), avec la référence. Texte
  injoignable → l'ouverture reste, l'état remplace le texte. Chargement (F6) : les layouts
  du livre et du chapitre jugent l'introuvable, puis le `loading.tsx` montre la page en
  squelette, la place des boutons de demande comprise ; le texte arrive dans un `Suspense`,
  avec un squelette de deux paragraphes et la place des boutons.
- **Titre du document** : « titre du chapitre — titre du livre · MOZART Lecture ».

## 13. Connexion, inscription et formulaires (F3)

### Pages de session : une page de garde, pas une carte

- **Composition** (`components/session/page-session.tsx`) : **une seule colonne de 28 rem,
  alignée à gauche, à toutes les largeurs**, comme les états et la page 404 : le titre
  (Newsreader 500, 2 rem, puis 3 rem dès 640 px, comme « Catalogue »), sans sur-titre ; une
  phrase en Instrument Sans, encre douce ; le formulaire, qui s'ouvre sur le **filet
  d'encre de 2 px** des états ; puis la sortie vers l'autre page (« Pas encore de
  compte ? Créer un compte », « Déjà un compte ? Se connecter »), sous un filet fin. Ni
  fond de carte, ni ombre, ni centrage, ni seconde colonne (une colonne vide à 1 440 px
  déséquilibrait la page).
- **Marge haute** : le conteneur et la marge du catalogue (2,5 rem en mobile, 4 rem
  au-dessus) ; à 360 px, 12 px d'air entre la queue du signet et le titre, comme au
  catalogue et au lecteur (mesuré).
- **Phrase de contexte**, tirée du seul `suivant` (aucun appel) : vers un chapitre,
  « Connectez-vous pour reprendre votre lecture. » ; sinon, « Connectez-vous pour lire le
  texte des chapitres. » (et leurs équivalents pour l'inscription).
- Titres : « Se connecter », « Créer un compte » ; titres de document « Connexion »,
  « Inscription ».

### Champs

- **Libellé** toujours visible, au-dessus : Instrument Sans 500, 15 px, encre. Jamais de
  libellé remplacé par un texte indicatif (`placeholder`).
- **Champ** : 44 px de haut partout, texte de 16 px (pas de zoom sur iOS), rayon de 6 px
  (contrôle), bord `--input` (3:1), fond `--card` (la feuille, posée sur le papier). Le
  `Input` de shadcn est composé (`classeChamp`), jamais réécrit. Focus : le contour plein de
  la section 3, sans l'anneau atténué de shadcn. Remplissage automatique : la feuille et
  l'encre de la charte, pas le bleu du navigateur.
- **Aide** sous le champ, 14 px, encre douce (« 8 caractères au moins. »), reliée par
  `aria-describedby`. **L'erreur remplace l'aide** : elle dit déjà ce qu'il faut faire.
- **`autocomplete`** : `name`, `email`, `current-password` (connexion), `new-password`
  (inscription). Contraintes HTML déclarées (`type="email"`, `required`, `minLength`) ; le
  formulaire porte `noValidate` : les messages viennent du serveur, dans le ton du site,
  reliés au champ, avec le focus géré (ci-dessous).
- **Mot de passe** : un bouton texte « Afficher » / « Masquer » dans le champ, à droite
  (`aria-controls`, nom accessible « Afficher le mot de passe »), cible de 44 px ; pas
  d'icône d'œil. Il redevient masqué à chaque envoi.

### Erreurs

- **Erreur d'un champ** : sous le champ, 15 px, graisse 500, `--destructive` (rouge brique,
  4,5:1 au moins, testé) ; le champ reçoit `aria-invalid` et un bord `--destructive`. La
  couleur ne porte jamais seule l'information : le message est écrit. Le rouge n'est pas
  l'orange : l'orange reste le signet.
- **Erreur du formulaire** (401, 400 de la passerelle, panne) : juste sous le filet d'encre,
  sans second filet épais : un titre en rouge brique, une phrase en encre douce, la
  référence (`x-request-id`) pour une panne seulement, puis un filet fin avant les champs.
- **Focus après l'envoi** : le premier champ en erreur, dans l'ordre du formulaire ; à
  défaut, le **titre** de l'erreur du formulaire (`tabIndex={-1}`, `w-fit`), le contour
  resserré au texte, comme le titre d'un état (section 7), jamais tout le bloc.
- **Textes** : 401, « L’adresse ou le mot de passe est incorrect. » (aucun champ désigné) ;
  409, « Un compte existe déjà avec cette adresse. Se connecter » (lien qui garde
  `suivant`) ; 400 de la passerelle, « Certains champs n’ont pas été acceptés. » ; champs,
  « Indiquez votre nom. », « Saisissez une adresse électronique valide, par exemple
  nom@exemple.fr. », « Le mot de passe doit compter 8 caractères au moins. ». L'interface ne
  valide que ce qu'imposent le contrat et le PRD ; la passerelle juge du reste.
- **Valeurs gardées** après une erreur : le nom et l'adresse ; **jamais le mot de passe**.

### Envoi

- Bouton pétrole de 44 px, pleine largeur en mobile, largeur naturelle au-dessus ; pendant
  l'envoi : « Connexion en cours… », « Création du compte… », `aria-disabled`, un second
  clic ignoré, et la même phrase dans une zone `role="status"`. Pas de spinner.

### En-tête connecté et menu de l'utilisateur

- **Sans session**, l'en-tête reste celui d'un visiteur : « Catalogue », « Connexion ».
  Avec une session confirmée par `/auth/moi`, « Connexion » cède la place au **nom**, suivi
  d'un chevron de 16 px qui se retourne à l'ouverture : même style qu'un lien de
  navigation (encre douce, encre pleine au survol ou menu ouvert, 40 px de haut, 44 en
  mobile), ellipse à 14 rem (11 rem sous 640 px). Ni avatar ni pastille d'initiales. Un
  lecteur d'écran entend « Compte : nom ». Jeton refusé ou passerelle en panne :
  l'en-tête redevient celui d'un visiteur, la page s'affiche.
- **Section courante** : sur `/demandes` (et `/enseignant/*` pour un enseignant), le
  déclencheur porte `aria-current="true"` et le repère de la section 5 (encre, graisse,
  trait orange).
- **Mobile** : le nom prend place sur la seconde ligne, après « Catalogue », au même écart.
- **Panneau** (`components/session/menu-utilisateur.tsx`, règles hors `@layer` dans
  `globals.css`) : une petite fiche de 16 rem, sur la feuille (`--popover`) ; filet d'encre
  de 2 px en haut, filet fin autour, rayon de panneau (8 px), **aucune ombre**. Il **pend
  sous le double filet** de l'en-tête (2 px d'air), comme le signet, sans le recouvrir ;
  aligné sur la marge droite du contenu au-dessus de 640 px, et à 16 px au moins des bords
  de l'écran en mobile. Un fondu de 150 ms, sans zoom ni glissement ; rien en mouvement
  réduit.
- **Contenu** : en tête, le nom (Newsreader 1,125 rem), l'adresse (14 px, encre douce) et,
  pour un enseignant, « Enseignant » en capitales (une métadonnée) ; un filet fin ;
  « Mes demandes », « Espace enseignant » (enseignant seulement) ; un filet fin ;
  « Se déconnecter », en encre, pas en rouge (on ne détruit rien). Chaque élément : 44 px,
  15 px ; survol et focus sur `--accent`, contour de focus à l'intérieur du panneau ; la page
  courante : `aria-current="page"`, graisse plus forte et un trait orange à gauche.
- **Clavier** (Radix) : Entrée, Espace ou flèche bas ouvrent le menu et donnent le focus au
  premier élément ; flèches haut et bas ; Échap ferme et rend le focus au déclencheur.
- **Déconnexion** : « Se déconnecter » est un bouton qui soumet le formulaire de
  déconnexion de l'en-tête (attribut `form`), placé hors du portail du menu ; jamais un
  lien, que le préchargement suivrait. Elle supprime le cookie et mène à l'accueil.

## 14. Les demandes : résumé et audio (F4)

### Boutons de demande (page de lecture)

- **Place** : sous l'ouverture du chapitre (titre, durée), avant le texte : on résume ou
  on écoute *au lieu* de lire. Rien de collant ni de flottant, rien dans le texte ou la
  marge : une fois la lecture commencée, ils sortent de l'écran. Ils n'apparaissent qu'une
  fois le texte arrivé (pas de demande sur un jeton refusé ou un texte injoignable).
- **Forme** : deux boutons secondaires, « Résumer ce chapitre » et « Écouter ce
  chapitre » : 44 px de haut, filet `--input` (3:1), sans fond, Instrument Sans 500 à
  15 px, rayon de contrôle (6 px) ; survol sur `--accent`. Le pétrole plein reste à l'action
  principale d'une page (« Commencer la lecture », « Se connecter »). Sous 480 px, ils
  s'empilent, de même largeur (celle du plus long) ; au-dessus, sur une ligne.
- **Deux formulaires**, une clé d'idempotence chacun, créée par le serveur au rendu
  (`crypto.randomUUID()`, champ caché), jamais au clic. Pendant l'envoi : « Envoi de la
  demande… » sur le bouton, `aria-disabled` sur les deux, un nouveau clic ignoré, la même
  phrase dans une zone `role="status"` ; pas de spinner.
- **Erreurs** : le bloc d'erreur de formulaire de la section 13, sous les boutons, sans
  filet ; le focus va sur son titre. 401 : « Votre session a expiré. » et « Se
  connecter » (retour au chapitre) ; 400 : « La demande n’a pas été acceptée. » ; champ
  caché falsifié : « La demande n’a pas pu être envoyée. », sans appel ; panne : son titre,
  son message et la référence.
- Après l'envoi : `/demandes?nouvelle=<id>`.

### `/demandes` : un registre, pas un tableau de bord

- **Page** : le conteneur et la marge haute du catalogue ; titre « Mes demandes »
  (Newsreader 500, 2 rem, puis 3 rem) ; une phrase, « Résumés et versions audio de vos
  chapitres, du plus récent au plus ancien. » ; tant qu'une demande avance, une ligne en
  14 px, encre douce : « Cette page se met à jour seule tant qu’une demande avance. »
- **Registre** (`.registre`) : une liste ordonnée de 56 rem au plus, ouverte par le filet
  d'encre de 2 px des états ; une entrée par demande, séparée par un filet fin. Ni carte,
  ni ombre, ni icône, ni compteur.
- **Entrée** (`.demande`) : la **date** en capitales (une métadonnée), chiffres
  tabulaires, « 21 DÉC. · 22 h 24 » : le « h » de l'heure échappe aux capitales
  (`normal-case`), comme le veut l'usage français ; dans une colonne de marge de 9,5 rem à 1 024 px,
  au-dessus du titre en mobile (fuseau supposé : `Africa/Casablanca`, celui de l'école,
  `lib/demandes/statut.ts`) ; le **titre** (`h2`) : le livre en Newsreader italique
  1,25 rem (lien vers la fiche, souligné d'orange au survol, `lang` du livre), puis
  « Chapitre 2 · Résumé » en Instrument Sans 15 px, encre douce (« Chapitre 2 » souligné à
  l'encre, lien vers le chapitre) ; le **badge** à droite.
- **Livre introuvable** : « Livre introuvable », en Instrument Sans, encre douce, sans
  lien ; passerelle en panne pour ce livre : « Titre indisponible », lien vers la fiche.
  La page tient dans les deux cas.
- **Demande envoyée** (`?nouvelle=<id>`) : `aria-current="true"`, un **trait d'encre** de
  3 px à gauche (pas d'orange : c'est un repère de lecture, pas un statut), la mention
  « Demande envoyée » en encre, graisse 600, et le focus sur son titre, une seule fois.
- **États** : vide, « Aucune demande pour le moment », une phrase qui dit où en faire une
  et « Parcourir le catalogue » ; jeton refusé, « Connectez-vous pour voir vos demandes » ;
  panne, l'état d'erreur avec la référence et « Réessayer » ; chargement
  (`loading.tsx`), trois entrées en squelette. Un rafraîchissement du suivi ne montre pas
  le squelette.

### Badges de statut : un tampon

- Le `Badge` de shadcn, composé (`.badge-statut`, hors `@layer`) : rectangle au rayon de
  2 px (jamais une pastille), 24 px de haut, Instrument Sans **600** à 13 px (lisibilité sur
  les pleins orange et pétrole), **toujours avec
  son mot** ; un lecteur d'écran entend « Statut : En cours ». L'avancement se lit aussi
  au remplissage, jamais à la seule couleur :

  | Statut | Mot | Forme |
  |---|---|---|
  | `en_attente` | En attente | filet et texte encre douce, sans fond |
  | `en_cours` | En cours | plein orange `--mise-en-avant`, texte `--mise-en-avant-foreground` |
  | `termine` | Terminée | plein `--primary`, texte `--primary-foreground` |
  | `echec` | Échec | filet et texte `--destructive` (rouge brique), sans fond |

- Contrastes des quatre badges testés dans les deux thèmes (`tests/theme.test.mjs`).

### Suivi et annonces

- `router.refresh()` toutes les 2 s, seulement tant qu'une demande est en attente ou en
  cours (décidé par le serveur à chaque rendu) ; jamais deux à la fois ; rien quand
  l'onglet est caché, un rafraîchissement dès son retour.
- Une zone `role="status"` permanente n'annonce que les **changements de statut** entre
  deux rendus : « Demande de résumé du chapitre 1, « Carnets d’un herboriste » :
  terminée. » Rien au premier affichage, rien pour toute la liste.

### Sous l'entrée : résumé, audio, échec (lot 2)

- **Place** : sous la ligne de l'entrée, alignés sur la colonne du titre (à 1 024 px, la
  colonne de date reste vide à leur gauche) ; 35 rem au plus. Une entrée en attente ou en
  cours n'a rien dessous.
- **Résumé** : composé comme un texte de lecture, comme le résumé de la fiche :
  Newsreader 1,125 rem (1,6), puis 1,1875 rem (1,65) dès 640 px, encre de lecture
  (`--lecture-encre`, 7:1), fer à gauche, chiffres elzéviriens, `lang` du livre, césure,
  `composerSelonLangue()` ; paragraphes par `paragraphes()` (`lib/lecture.ts`), séparés par
  0,9 em. Ni cadre, ni guillemets, ni mise en citation : c'est un texte, pas un encart.
- **Audio** : le lecteur natif demandé par le professeur, `<audio controls
  preload="metadata">` sur `/medias/{mediaId}`, pleine largeur de la colonne (328 px à
  360 px, 560 px à 1 440 px, mesurés). Il est posé sur la feuille (`--card`), avec un filet
  fin, un rayon de panneau (8 px) et 12 px d'air, sous une étiquette visible « Écouter le
  chapitre n » (14 px, encre douce), qui est aussi son nom accessible
  (`aria-labelledby`). `color-scheme` suit le thème : commandes claires sur le papier,
  sombres la nuit. Sans prise en charge de l'audio : un lien de téléchargement.
- **Échec** : « Raison : » en encre, graisse 500, puis le champ `erreur` de la demande,
  typographié, en encre douce, 15 px ; « La demande n’a pas abouti. » sans message. Pas de
  rouge en plus du badge.
- **Résultat illisible** (404 ou panne de `GET /api/v1/resultats/{id}`) : une phrase en
  encre douce (« Le résultat est indisponible pour le moment… »), la référence pour une
  panne ; la demande reste « Terminée », le registre tient.
- **En attendant le résultat** (un `Suspense` par entrée) : une ligne d'encre douce,
  « Chargement du résumé… » ou « Chargement de la version audio… », à la place du
  résultat ; le badge, lui, n'attend pas. La raison d'un échec s'affiche tout de suite.
- Les résultats sont relus à chaque rendu (`cache: 'no-store'`, pas de mémoire serveur) ;
  le suivi s'arrête dès qu'aucune demande n'est active, ce qui borne ces lectures.

## 15. L'espace enseignant (F5)

Un atelier d'édition, pas une console d'administration : la grammaire des pages existantes
(une colonne, le filet d'encre, les états, le tampon de statut), sans tableau ni carte.

### Repère et folio

- **Repère** (`components/enseignant/repere.tsx`, `.atelier-repere`), comme celui du
  lecteur : à gauche, le retour (« ← Catalogue » sur la création, « ← Ajouter un livre »
  sur la fiche de travail) ; à droite, le **folio** « Étape 1 sur 2 » ou « Étape 2 sur 2 »,
  en capitales, encre douce : une métadonnée de position, comme « Chapitre 3 sur 12 ».
- **Jamais un sur-titre** : le folio a sa propre ligne, au-dessus de la page, séparée du
  titre par un grand blanc (`.atelier-ouverture` : 2,5 rem, puis 3,5 rem dès 1 024 px ;
  40 px mesurés à 360 px, 56 px à 1 440 px). Rien ne le colle au `h1`.
- Conteneur `.atelier-page` : celui du catalogue (72 rem au plus, 2,5 rem de marge haute
  en mobile, 3 rem au-dessus).

### `/enseignant/livres` : « Ajouter un livre »

- Une colonne de **36 rem**, alignée à gauche, comme les pages de session (section 13) :
  le repère, le titre (Newsreader 500, 2 rem puis 3 rem), une phrase qui annonce les deux
  étapes et le brouillon, puis le formulaire sous le filet d'encre de 2 px.
- **Champs du contrat seulement** : Titre, Auteur, Année, Langue, Résumé ; les règles de
  champ, d'erreur, de focus et d'envoi de la section 13. Le caractère facultatif est dit
  par l'aide (« Facultative. En chiffres, par exemple 1862. »), jamais par un astérisque.
- **Année et Langue** côte à côte dès 480 px (`.champs-paire`), empilées en dessous. Langue
  pré-remplie à « fr », aide « Code à deux lettres, par exemple fr ou en. »
- **Résumé** : le `Textarea` de shadcn, composé comme un champ (feuille, bord `--input`,
  rayon de contrôle, 16 px, interligne aéré), 6 lignes, extensible verticalement.
- Envoi : « Créer la fiche », « Création de la fiche… » pendant l'envoi.
- **Textes** : « Indiquez le titre du livre. », « Indiquez l’auteur du livre. »,
  « Saisissez l’année en chiffres, par exemple 1862. », « Indiquez la langue du livre,
  par exemple fr. », « Saisissez un code de langue à deux lettres, par exemple fr ou
  en. » ; 400 de la passerelle, « Certains champs n’ont pas été acceptés. » ; 401, « Votre
  session a expiré. » et « Se connecter » ; 403, « Cet espace est réservé aux
  enseignants. » ; panne, son titre et la référence.

### Accès refusé

- Un étudiant (rôle lu par `/auth/moi`) voit l'état de la section 7, en `h1` : « Cet
  espace est réservé aux enseignants », une phrase qui dit ce qu'il peut faire, et deux
  sorties (« Parcourir le catalogue », « Mes demandes »). Aucun formulaire. La passerelle
  reste seule juge : une 403 à l'envoi donne le même message dans le bloc d'erreur.
- Jeton refusé : « Connectez-vous pour ajouter un livre », avec « Se connecter ». Panne :
  l'état d'erreur avec la référence et « Réessayer ».

### `/enseignant/livres/[id]` : la fiche de travail

- **Composition** (`.atelier`) : la couverture générée, en aperçu de ce que verra le
  catalogue (6,5 rem, 8 rem dès 640 px, 10 rem dès 1 024 px, non collante) ; le titre
  (Newsreader 500, 1,75 rem, 2,5 rem puis 3 rem) et l'auteur en italique ; le colophon ; le
  résumé ; l'étape du texte dessous, sur toute la largeur (lot 2). Colonne de 56 rem au plus.
- **Colophon** : celui de la fiche publique, ouvert par le **statut** ; puis année, langue,
  chapitres et longueur (seulement s'il y a un texte : rien n'annonce une absence chiffrée),
  « Créée le » et « Modifiée le » (seulement après une modification), dans le fuseau de
  l'école : « 21 déc. 2026, 23 h 58 ».
- **Phrase de statut**, sous le colophon, encre douce : brouillon, « Ce livre est un
  brouillon : il n’apparaît pas encore dans le catalogue. Il y entrera quelques secondes
  après l’import de son texte. » ; disponible, « Ce livre est disponible dans le
  catalogue. ». Après la création (`?cree=1`), « **Fiche créée.** » en tête, en encre,
  graisse 600, et le focus sur le titre du livre, une seule fois.
- Livre inconnu ou identifiant mal formé : « Ce livre est introuvable », en vrai 404. Depuis
  F6, l'accès puis l'existence sont jugés dans le layout du segment, avant le `loading.tsx`.

### Statut d'un livre : le tampon

- Le tampon des demandes (section 14, `.badge-statut`), qui écrit toujours son mot ; un
  lecteur d'écran entend « Statut : Brouillon ». Il se lit **sans la couleur** : le mot et
  le remplissage portent le sens.

  | Statut | Mot | Forme |
  |---|---|---|
  | `brouillon` | Brouillon | filet et texte encre douce, sans fond (pas encore publié) |
  | `disponible` | Disponible | plein `--primary`, texte `--primary-foreground` |

- **Pas d'orange** : un statut stable n'est pas « en cours ». Contrastes testés dans les
  deux thèmes (`tests/theme.test.mjs`).

### L'étape du texte (lot 2)

- **Section « Le texte »** (`components/enseignant/section-texte.tsx`, `.import`), sous la
  fiche de travail, après le filet d'encre de 2 px : le `h2`, une phrase (brouillon :
  « Choisissez le fichier du livre, puis importez-le. » ; disponible : « Vous pouvez
  importer une nouvelle version du texte. »), le formulaire, et le **rappel du format**
  tout près : à droite dès 1 024 px (19 rem, 3 rem de gouttière), dessous en mobile.
- **Champ de fichier** : un vrai `<input type="file" accept=".txt,text/plain">`, masqué à
  la vue (`sr-only`) mais pas au clavier ni aux lecteurs d'écran ; son nom accessible,
  « Fichier texte Choisir un fichier », reprend le libellé et le texte du bouton visible
  (WCAG 2.5.3). La **zone de dépôt** (`.zone-depot`) est son `<label>` : feuille, **filet plein
  `--input`** (jamais de pointillés), rayon de panneau ; un faux bouton secondaire
  « Choisir un fichier » (« Choisir un autre fichier » une fois choisi) et « ou déposez-le
  ici », encre douce, effacé sur un écran tactile (`pointer: coarse`). Pendant un
  glisser : fond `--accent`, filet d'encre (contrastes testés). Le focus du champ se voit
  sur le bouton : contour plein de 2 px (section 3). Le glisser-déposer remplit le vrai
  champ : c'est un plus, jamais le seul chemin.
- **Sous la zone** : notre propre ligne, « exemple-livre.txt · 869 octets » ou « Aucun
  fichier choisi. » (le texte natif du navigateur n'est jamais montré), puis l'aide « Un
  texte .txt en UTF-8, de 2 Mo au plus. » et le lien « Voir le format attendu » vers le
  rappel. Tailles en octets, Ko et Mo à la française (1 Ko = 1 024 octets, arrondi au
  dixième supérieur : 2 097 153 octets donnent « 2,1 Mo », jamais « 2 Mo »).
- **Vérification au choix et à l'envoi**, dans le navigateur (rien ne part) puis dans la
  Server Action : « Choisissez un fichier texte (.txt). », « Le fichier doit être un texte
  au format .txt. », « Le fichier pèse 2,5 Mo : la limite est de 2 Mo. » ; filet
  `--destructive` sur la zone, `aria-invalid`, focus sur le champ. 413 de la passerelle :
  « Le fichier dépasse la taille autorisée de 2 Mo. », au même endroit. 400 : « Le texte
  n’a pas été accepté. », « Vérifiez qu’il s’agit d’un texte enregistré en UTF-8, qui
  contient au moins un mot. », dans le bloc d'erreur.
- **Remplacement** : si le livre a déjà un texte, une phrase en encre, graisse 500, avant
  le champ : « Ce livre a déjà un texte : 3 chapitres. Un nouvel import le remplacera
  entièrement. » Le bouton devient « Remplacer le texte » (sinon « Importer le texte » ;
  « Import en cours… » pendant l'envoi). Pas de dialogue de confirmation, pas de rouge :
  l'action est voulue et se refait.

### Rappel du format

- Un **extrait de manuscrit annoté** (`components/enseignant/rappel-format.tsx`,
  `<figure>`), tiré de `docs/exemple-livre.txt`, sur la feuille, en Newsreader : la page
  de titre en encre douce, notée « ignorée » en marge ; chaque ligne « ## » en encre, le
  `##` en Instrument Sans 600 suivi d'une **espace rendue visible** (un petit crochet
  couché, comme ␣ ; un lecteur d'écran entend « suivi d’une espace »), notée « → chapitre
  n » ; une ligne de texte courte entre deux. **Ni chasse fixe, ni bloc de code.**
- Titre « Le format du texte » (`h3`), une phrase, puis les règles du contrat en quatre
  phrases : page de titre ignorée, « Texte intégral » sans aucun « ## », UTF-8 et 2 Mo,
  remplacement complet.

### Suivi jusqu'à « disponible »

- Après la 202, une **zone `role="status"`** permanente, au-dessus du formulaire,
  annonce « Texte reçu : 3 chapitres, 127 mots. », dans un panneau (feuille, filet fin,
  rayon de panneau), puis :
  - en cours : le tampon orange « En cours » (le seul orange de la page, celui des
    demandes : la publication est bien « ce qui est en cours »), « Publication dans le
    catalogue… » et « Cette page se met à jour seule. Si vous la rechargez, le livre
    restera affiché en brouillon jusqu’à sa publication. » (remplacement : « l’ancien
    texte restera affiché jusqu’à la publication du nouveau. ») ;
  - publié : « Le livre est disponible dans le catalogue. » et le bouton plein pétrole
    « Voir la fiche publique » ;
  - au bout de 60 s : « La publication tarde. Rechargez la page dans un instant. »
- La page se relit toutes les 2 s (le mécanisme de F4, `rafraichissement-periodique.ts`),
  jamais dans un onglet caché, jamais deux fois à la fois ; elle s'arrête dès la
  publication ou au bout de 60 s. La publication se juge sur la fiche relue : un
  brouillon devenu disponible, ou un livre disponible dont `majLe` a changé.
- Le colophon et le tampon de statut se mettent à jour sans recharger.

### Lien vers la fiche publique

- Livre disponible : « Voir la fiche publique », lien souligné sous la phrase de statut,
  vers `/livres/{id}`. Juste après une publication, le bouton de l'avis le remplace : le
  lien du colophon s'efface (`:has()`), jamais deux fois sur le même écran.

## 16. La qualité de l'interface (F6)

### Les quatre états de chaque page

| Page | Chargement | Vide | Erreur | Introuvable |
|---|---|---|---|---|
| `/` | `(catalogue)/loading.tsx` | « Aucun livre » ou « Aucun résultat » | état par nature, puis `error.tsx` | — |
| `/livres/[id]` | `(fiche)/loading.tsx` | « Aucun chapitre » | état, puis `livres/[id]/error.tsx` | `livres/not-found.tsx` |
| `/livres/[id]/lire/[n]` | `lire/[numero]/loading.tsx` | — | état, puis `livres/[id]/error.tsx` | `lire/not-found.tsx` |
| `/demandes` | `loading.tsx` (F4) | « Aucune demande » | état, puis `demandes/error.tsx` | — |
| `/connexion`, `/inscription` | `loading.tsx` | — | bloc d'erreur, puis `error.tsx` | — |
| `/enseignant/livres` | `(ajout)/loading.tsx` | — | état, puis `enseignant/error.tsx` | — |
| `/enseignant/livres/[id]` | `[id]/loading.tsx` | « pas encore de texte » | état, puis `enseignant/error.tsx` | `enseignant/livres/not-found.tsx` |

- **Introuvable avant le chargement** : un `loading.tsx` ouvre le streaming, et Next.js
  répond alors 200 même à un `notFound()`. Les vérifications d'existence vivent donc dans
  un `layout.tsx` du segment (livre ; numéro du chapitre ; accès puis livre dans l'espace
  enseignant), et chaque `loading.tsx` est rangé dans un groupe de routes
  (`(catalogue)`, `(fiche)`, `(ajout)`) pour ne jamais envelopper un tel layout. Les pages
  gardent leurs propres gardes : Next.js les rend en parallèle de leurs layouts. Un test
  (`tests/structure.test.mjs`) refuse un `loading.tsx` au-dessus d'un layout qui appelle
  `notFound()`.
- **Pages introuvables** au segment parent : celle du livre sert la fiche et le lecteur
  pour un livre ; celle du chapitre, les numéros. Titres du document : « Livre
  introuvable », « Chapitre introuvable », « Page introuvable ».

### Squelettes : la forme exacte, mesurée

- Ce qui est connu d'avance reste du texte (titres de page, libellés, aides, rappel du
  format, repères) ; seule la donnée devient une barre (`components/squelette.tsx` :
  `Barre`, `VOILE`, `ZoneChargement`, `ChampSquelette`, `BoutonSquelette`,
  `ColophonSquelette`, `TitreSquelette`, `TexteVoile`).
- La largeur d'un bouton vient de son libellé, invisible ; une phrase connue mais tenue
  par la donnée passe en `TexteVoile` (texte transparent sur le voile, mêmes retours à la
  ligne) ; un titre de livre a deux lignes sous 1 024 px, une au-dessus.
- Mesure (build de production, relais de 2,5 s, navigation dans l'application) : 0 px
  d'écart sur ce qui précède la donnée à 360 et 1 440 px, et un décalage cumulé nul, sauf
  le lecteur (0,005 à 1 440 px, la longueur du texte) et `/demandes` (0,021 à 360 px, la
  longueur de la liste). Restent hors de portée, et c'est voulu : la longueur d'un texte,
  d'une liste ou d'un résumé facultatif.
- `ZoneChargement` : `role="status"` et une annonce « Chargement de … » pour les lecteurs
  d'écran ; le squelette lui-même est `aria-hidden`.

### Erreurs imprévues

- `components/erreur-imprevue.tsx`, partagé par `app/error.tsx`, `livres/[id]/error.tsx`,
  `demandes/error.tsx` et `enseignant/error.tsx` : l'état de la section 7 en `h1`, un titre
  par contexte (« Cette page du livre n’a pas pu s’afficher »…), « Réessayer », une sortie,
  et la référence (le `digest` de Next.js), jamais le message ni la pile ; sans digest, la
  phrase ne demande pas de signaler l'erreur, et la consigne n'est jamais dite deux fois.
  Le focus va au titre.
- Titre du document d'une erreur : un `error.tsx` ne peut exporter de metadata, d'où un
  `<title>` de React 19 ; mais celui des metadata de Next.js reste dans `<head>`, dans un
  ordre qui varie, et arrive parfois après le montage (segment en streaming, `/demandes`).
  Un `MutationObserver` sur `<head>` réimpose le titre tant que l'état est affiché, et se
  débranche au démontage, quand Next.js reprend la main. Un contournement assumé, à revoir
  si Next.js ouvre les metadata aux `error.tsx`.
- `app/global-error.tsx` : la panne du layout racine ; son propre `<html>`, la marque seule
  en tête, « Le site n’a pas pu s’afficher ».

### Titres du document

- Une page, un titre : « Catalogue », « « phare » · Catalogue » pendant une recherche, puis
  ceux des sections 12 à 15, et ceux des pages introuvables et des erreurs ci-dessus.

### Écarts et constats

- La redirection d'un utilisateur déjà connecté sur `/connexion` et `/inscription` est
  diffusée sous le `loading.tsx` (réponse 200, puis navigation). `proxy.ts` ne voit que la
  présence du cookie, pas sa validité : un 307 sur cette seule présence renverrait hors de
  `/connexion` un utilisateur dont le cookie a expiré, qui ne pourrait plus se reconnecter.
  Seule la page, après `/auth/moi`, sait que la session est valide.
- Limite de Next.js 16 (préexistante, déjà sur `main`) : la réponse 404 d'un `notFound()`
  lancé avant le streaming est une coquille vide (`<html id="__next_error__">`), que le
  client remplit avec la page introuvable ; sans JavaScript, la page est blanche, et le
  titre du document est d'abord « MOZART Lecture ». La documentation livrée n'offre aucune
  option pour la rendre côté serveur ; le code de Next.js le confirme
  (`server/app-render/app-render.js`, `getErrorRSCPayload`). Seule une page sans route
  (`/nulle-part`) est rendue côté serveur. Contournement possible, non retenu : une
  réécriture dans `proxy.ts`, qui demanderait un appel de plus à la passerelle par page.

### Accessibilité (lot 2)

- Mesuré dans le DOM du build de production, 16 pages en clair et en sombre : contraste de
  chaque texte visible contre son fond composé (couleurs OKLCH converties en sRGB) ; plus
  faible 5,28:1 (clair) et 8,06:1 (sombre), aucun sous 4,5:1. Identifiants uniques, un
  `label` par champ, un nom pour chaque lien et bouton, un seul `h1`, pas de saut de niveau.
- Clavier : chaque page s'ouvre sur « Aller au contenu » ; le focus est visible à chaque
  arrêt (le champ de fichier le montre sur son bouton). Menu : Entrée l'ouvre, les flèches
  le parcourent, Échap le ferme et rend le focus ; « Mes demandes » porte
  `aria-current="page"`.
- Titre du document : il suit l'état affiché. « Espace réservé aux enseignants » pour un
  étudiant, « Connexion requise », « Espace enseignant indisponible » ; « Fiche
  indisponible » et « Chapitre indisponible » en panne.
- L'accès à l'ajout d'un livre est jugé dans un layout, au-dessus du `loading.tsx` : un
  étudiant ne voit jamais le squelette du formulaire.

### Largeurs (lot 2)

- De 320 à 1 440 px (320, 360, 768, 1 024, 1 440) : aucun défilement horizontal, aucun
  élément hors de la fenêtre, texte de 12 px au moins (les capitales), cibles de 24 px au
  moins. La marque de l'en-tête a une cible de 46 px de haut (marge négative, la mise en
  page ne bouge pas).

### Typographie et en-tête (lot 2)

- Guillemets anglais : `guillemetsAnglais()` tourne `"` en “ ou ” selon sa place, à
  l'affichage seulement ; un guillemet ambigu reste droit.
- La décision de l'en-tête (lien courant, section du menu, entrées selon le rôle) vit dans
  `lib/navigation.ts`, pure et testée.
- Tampon de statut dans un colophon : calé sur le haut de sa ligne (24 px), il est centré
  sur les valeurs voisines (il descendait de 0,7 px).

### Passerelle arrêtée (lot 2)

- Aucune page blanche, aucune pile : chaque page montre son état (catalogue et `/demandes`
  sous leur titre, la fiche, le lecteur et l'espace enseignant en `h1`), avec la référence
  et « Réessayer » ; l'en-tête passe en visiteur (la session n'est plus confirmée). Un envoi
  de connexion ou d'inscription donne « Le service est injoignable », le focus sur ce
  titre, le mot de passe vidé. `/medias/{id}` répond 502 en Problem Details.
