// Tests des fonctions pures de l'import (aucun accès réseau) :
//   node --test scripts/import-livres/

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { avecClasse, contenuDe, decoderEntites, htmlVersTexte } from './html.mjs';
import {
  auteurLisible, chapitresDe, compterMots, construireFichier, decouperChapitres,
  decouperEnParties, retirerLicenceGutenberg, titreLisible, valeurRomaine,
} from './texte.mjs';
import { filtrerCatalogue } from './gutenberg.mjs';
import { metadonnees, sousPages } from './wikisource.mjs';

const phrase = (n) => Array.from({ length: n }, (_, i) => `mot${i}`).join(' ');

// Le découpage du contrat (docs/contrats/api.md), tel que contenu le fait.
function decouperCommeContenu(fichier) {
  const morceaux = [];
  for (const ligne of fichier.split('\n')) {
    if (ligne.startsWith('## ')) morceaux.push({ titre: ligne.slice(3).trim(), lignes: [] });
    else morceaux.at(-1)?.lignes.push(ligne);
  }
  return morceaux.map((m) => ({ titre: m.titre, nbMots: compterMots(m.lignes.join('\n').trim()) }));
}

test('retire l\'en-tête et la licence de Gutenberg', () => {
  const brut = '\uFEFFThe Project Gutenberg eBook of X\r\nLicence...\r\n'
    + '*** START OF THE PROJECT GUTENBERG EBOOK X ***\r\n\r\nProduced by Quelqu\'un\r\n\r\n'
    + 'Le texte.\r\n*** END OF THE PROJECT GUTENBERG EBOOK X ***\r\nLicence encore';
  assert.equal(retirerLicenceGutenberg(brut), 'Le texte.');
});

test('repère « CHAPITRE I. Titre » et écarte le sommaire', () => {
  const texte = [
    'TABLE', 'CHAPITRE I. Le départ.', 'CHAPITRE II. Le retour.',
    'CHAPITRE I.\nLe départ.', phrase(40),
    'CHAPITRE II[1].\nLe retour.', phrase(50),
  ].join('\n\n');
  const chapitres = decouperChapitres(texte);
  assert.deepEqual(chapitres.map((c) => c.titre), ['CHAPITRE I. Le départ.', 'CHAPITRE II[1]. Le retour.']);
  assert.deepEqual(chapitres.map((c) => compterMots(c.texte)), [40, 50]);
});

test('joint un numéro seul à son sous-titre en capitales', () => {
  const texte = ['I', 'EST-CE LE FANTÔME?', phrase(40), 'II', 'OÙ, POUR LA PREMIÈRE FOIS,\nMM. DEBIENNE\nDONNENT', phrase(40)]
    .join('\n\n');
  assert.deepEqual(decouperChapitres(texte).map((c) => c.titre),
    ['I. EST-CE LE FANTÔME?', 'II. OÙ, POUR LA PREMIÈRE FOIS, MM. DEBIENNE DONNENT']);
});

test('ne prend pas « M. Faure » ni une date pour un chapitre', () => {
  const texte = ['MDCCCXXIX.', phrase(40), 'I', phrase(40), 'M. Faure entra.', phrase(10), 'MM. Richard sourit.', 'II', phrase(40)]
    .join('\n\n');
  assert.deepEqual(decouperChapitres(texte).map((c) => c.titre), ['I', 'II']);
  assert.equal(valeurRomaine('MDCCCXXIX'), 1829);
  assert.equal(valeurRomaine('XIV'), 14);
});

test('un titre de partie passe devant le chapitre suivant', () => {
  const texte = ['LIVRE PREMIER', 'CHAPITRE I', phrase(40), 'CHAPITRE II', phrase(40)].join('\n\n');
  assert.deepEqual(decouperChapitres(texte).map((c) => c.titre), ['LIVRE PREMIER · CHAPITRE I', 'CHAPITRE II']);
});

test('remet en paragraphes les lignes coupées, garde les vers', () => {
  // Le premier paragraphe n'a pas de point final : il ne doit pas passer pour un sous-titre.
  const ligne = 'une ligne de prose assez longue pour être coupée par Gutenberg';
  const texte = ['CHAPITRE I', `${ligne}\n${ligne}`, 'Vers un,\nvers deux.', phrase(40), 'CHAPITRE II', phrase(40)].join('\n\n');
  const [premier] = decouperChapitres(texte);
  assert.ok(premier.texte.startsWith(`${ligne} ${ligne}\n\nVers un,\nvers deux.`));
});

test('sans chapitres, découpe en parties de taille voisine', () => {
  // 91 paragraphes de 100 mots : le reste de 100 mots rejoint la troisième partie.
  const texte = Array.from({ length: 91 }, () => phrase(100)).join('\n\n');
  const parties = decouperEnParties(texte, 3000);
  assert.deepEqual(parties.map((p) => p.titre), ['Partie 1', 'Partie 2', 'Partie 3']);
  assert.deepEqual(parties.map((p) => compterMots(p.texte)), [3000, 3000, 3100]);
  assert.equal(chapitresDe(texte).length, 3);
});

test('le fichier respecte le contrat d\'import de contenu', () => {
  const chapitres = [
    { titre: 'Le départ', texte: 'Un deux trois.\n## pas un chapitre\n\nQuatre.' },
    { titre: 'Le\nretour', texte: phrase(5) },
  ];
  const fichier = construireFichier({ titre: 'Titre', auteur: 'Auteur', source: 'Source' }, chapitres);
  assert.deepEqual(decouperCommeContenu(fichier), [
    { titre: 'Le départ', nbMots: 7 }, { titre: 'Le retour', nbMots: 5 },
  ]);
});

test('rend lisibles les auteurs et les titres du catalogue Gutenberg', () => {
  assert.equal(auteurLisible('Leroux, Gaston'), 'Gaston Leroux');
  assert.equal(auteurLisible('Tolstoy, Leo, graf'), 'Leo Tolstoy');
  assert.equal(auteurLisible('Voltaire'), 'Voltaire');
  assert.equal(titreLisible('Lucifer : $b roman moderne'), 'Lucifer : roman moderne');
});

test('extrait le texte d\'une page Wikisource sans les bandeaux ni les numéros de page', () => {
  const html = `<div class="mw-parser-output"><div class="ws-noexport"><div>Bandeau <a href="/x">lien</a></div></div>
    <style>.a{}</style><h2 id="I">I<div> </div><span class="sc">dans lequel</span></h2>
    <p>Premier&#160;: <span><span class="pagenum ws-pagenum" id="2"></span></span>paragraphe<sup class="reference"><a>[1]</a></sup>.
    </p><p>Vers un<br />vers deux &amp; fin.</p><figure><figcaption>Image</figcaption></figure>
    <div style="display:none">caché</div><ol class="references"><li>note</li></ol></div>`;
  assert.equal(htmlVersTexte(html), 'Premier\u00a0: paragraphe.\n\nVers un\nvers deux & fin.');
  assert.equal(htmlVersTexte(html, { titres: true }).split('\n')[0], '## I dans lequel');
  assert.equal(decoderEntites('&laquo;&#x25ba;&#32;&inconnu;'), '«► &inconnu;');
});

test('lit le sommaire et les métadonnées d\'une page principale Wikisource', () => {
  const html = `<div class="headertemplate-author"><a href="/wiki/Auteur:Jules_Verne">Jules Verne</a></div>
    <div id="ws-data" class="ws-noexport"><span class="ws-author"><a href="/wiki/Auteur:Jules_Verne">Jules Verne</a></span>
    <span class="ws-publisher">J. Hetzel</span><span class="ws-year">1873</span></div>
    <a href="/wiki/Le_Tour/Texte_entier">Texte entier</a>
    <ul><li><a href="/wiki/Le_Tour/Chapitre_1">Chapitre I</a> - Dans lequel&#160;Fogg</li>
    <li><a href="/wiki/Le_Tour/Chapitre_2">Chapitre II</a> - Où</li></ul>
    <a href="/wiki/Le_Tour/Chapitre_1#note">encore</a><a href="/wiki/Autre/Page">autre</a>`;
  assert.deepEqual(metadonnees(html), { auteur: 'Jules Verne', annee: 1873, editeur: 'J. Hetzel' });
  assert.deepEqual(sousPages(html, 'Le Tour'), [
    { page: 'Le Tour/Chapitre 1', titre: 'Chapitre I - Dans lequel Fogg' },
    { page: 'Le Tour/Chapitre 2', titre: 'Chapitre II - Où' },
  ]);
  assert.equal(contenuDe(html, avecClasse('absente')), null);
});

test('lit le catalogue hors ligne de Gutenberg (CSV)', () => {
  const csv = 'Text#,Type,Issued,Title,Language,Authors,Subjects,LoCC,Bookshelves\n'
    + '1,Text,1971,"Un ""titre""\nsur deux lignes",en,"Doe, John, 1800-1850",,,\n'
    + '4650,Text,2003,"Candide, ou l\'optimisme",fr,"Voltaire, 1694-1778",Satire,PQ,Philosophie\n'
    + '9,Sound,2003,Audio,fr,X,,,\n'
    + '62215,Text,2020,Le Fantôme de l\'Opéra,fr,"Leroux, Gaston, 1868-1927",Romans,,\n';
  const enFrancais = filtrerCatalogue(csv, { langue: 'fr', nombre: 5 });
  assert.deepEqual(enFrancais.map((l) => [l.id, l.titre, l.auteur]), [
    [4650, 'Candide, ou l\'optimisme', 'Voltaire'], [62215, 'Le Fantôme de l\'Opéra', 'Gaston Leroux'],
  ]);
  assert.equal(filtrerCatalogue(csv, { ids: [1], nombre: 5 })[0].titre, 'Un "titre" sur deux lignes');
  assert.deepEqual(filtrerCatalogue(csv, { langue: 'fr', sujet: 'satire', nombre: 5 }).map((l) => l.id), [4650]);
  assert.deepEqual(filtrerCatalogue(csv, { langue: 'fr', recherche: 'LEROUX', nombre: 5 }).map((l) => l.id), [62215]);
  assert.equal(auteurLisible('Kennedy, John F. (John Fitzgerald), 1917-1963; Autre'), 'John F. Kennedy');
});
