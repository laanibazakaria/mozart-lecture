// Source Wikisource : du scraping de pages HTML. Pour chaque livre, on lit la page
// principale (rendue en HTML par l'API MediaWiki « parse »), on y repère le sommaire, les
// liens vers les sous-pages des chapitres, l'auteur et l'année, puis on lit chaque chapitre
// et on en extrait le texte. Wikimedia accepte les robots qui s'identifient et vont doucement
// (https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_User-Agent_Policy) :
// une requête à la fois, une pause entre deux, et « maxlag » pour céder la place si les
// serveurs sont chargés.

import { avecClasse, contenuDe, htmlVersTexte, liens, texteBrut } from './html.mjs';
import { pause, telecharger } from './reseau.mjs';
import { chapitresDe, compterMots, decouperEnParties, raccourcir, TAILLE_MAX_FICHIER } from './texte.mjs';

const PAUSE_MS = 1000;
const PROFONDEUR_MAX = 3; // livre / tome / chapitre
const SOUS_PAGES_EXCLUES = /^(?:Texte entier|Audio|Index|Notes?)$/i;

const api = (langue) => `https://${langue}.wikisource.org/w/api.php`;

async function appelApi(langue, parametres) {
  const url = `${api(langue)}?${new URLSearchParams({ format: 'json', formatversion: '2', maxlag: '5', ...parametres })}`;
  for (let essai = 1; ; essai += 1) {
    const reponse = await telecharger(url, { json: true });
    await pause(PAUSE_MS);
    if (reponse.error?.code === 'maxlag' && essai < 4) {
      await pause(5000 * essai);
      continue;
    }
    if (reponse.error) throw new Error(`Wikisource : ${reponse.error.info ?? reponse.error.code}`);
    return reponse;
  }
}

/** Le HTML d'une page, après redirection : { titre, html }. */
async function lirePage(langue, page) {
  const { parse } = await appelApi(langue, {
    action: 'parse', page, prop: 'text', redirects: '1',
    disableeditsection: '1', disablelimitreport: '1', disabletoc: '1',
  });
  return { titre: parse.title, html: parse.text };
}

/**
 * Les sous-pages d'une page, dans l'ordre du sommaire : [{ page, titre }]. Le titre est la
 * ligne du sommaire (« Chapitre I - Dans lequel… ») quand le lien est dans une liste.
 */
export function sousPages(html, titrePage) {
  const prefixe = `${titrePage}/`;
  const vues = new Set();
  const resultat = [];
  for (const { href, texte, ligne } of liens(html)) {
    if (!href.startsWith('/wiki/')) continue;
    let page;
    try {
      page = decodeURIComponent(href.slice('/wiki/'.length).split('#')[0]).replace(/_/g, ' ');
    } catch {
      continue;
    }
    if (!page.startsWith(prefixe) || vues.has(page)) continue;
    const suite = page.slice(prefixe.length);
    if (SOUS_PAGES_EXCLUES.test(suite)) continue;
    vues.add(page);
    resultat.push({ page, titre: raccourcir(ligne || texte || suite, 150) });
  }
  return resultat;
}

/** Auteur et année, lus dans les données « ws-data » ou l'en-tête de la page. */
export function metadonnees(html) {
  const lire = (classe) => {
    const contenu = contenuDe(html, avecClasse(classe));
    return contenu ? texteBrut(contenu) : '';
  };
  const auteur = lire('ws-author') || lire('headertemplate-author');
  const annee = /\b(\d{3,4})\b/.exec(lire('ws-year') || lire('headertemplate-reference'))?.[1];
  return { auteur: auteur || null, annee: annee ? Number(annee) : null, editeur: lire('ws-publisher') || null };
}

/**
 * Les chapitres sous une page : ses sous-pages s'il y en a (en descendant dans les tomes),
 * sinon son propre texte. taille compte les octets déjà lus, pour s'arrêter au-delà de 2 Mo.
 */
async function chapitresSous(langue, { page, titre }, profondeur, taille, journal) {
  const { titre: vraiTitre, html } = await lirePage(langue, page);
  const liste = profondeur < PROFONDEUR_MAX ? sousPages(html, vraiTitre) : [];
  const texte = htmlVersTexte(html);
  if (liste.length === 0 || (profondeur > 0 && compterMots(texte) > 300)) {
    taille.octets += Buffer.byteLength(texte, 'utf8');
    return [{ titre, texte }];
  }
  const chapitres = [];
  for (const sous of liste) {
    if (taille.octets > TAILLE_MAX_FICHIER) throw new Error('texte de plus de 2 Mo : livre écarté');
    journal(`  lecture de « ${sous.page} »`);
    const titreSous = profondeur > 0 ? { ...sous, titre: raccourcir(`${titre} · ${sous.titre}`, 150) } : sous;
    chapitres.push(...await chapitresSous(langue, titreSous, profondeur + 1, taille, journal));
  }
  return chapitres;
}

/** Les livres d'une catégorie (« Romans de Jules Verne ») : des titres de pages principales. */
export async function chercher({ langue, categorie, titres, nombre }) {
  if (titres?.length) return titres.map((titre) => ({ titre, langue }));
  const { query } = await appelApi(langue, {
    action: 'query', list: 'categorymembers', cmtitle: `Category:${categorie}`,
    cmnamespace: '0', cmtype: 'page', cmlimit: String(Math.min(nombre * 3, 500)),
  });
  return query.categorymembers
    .map((membre) => membre.title)
    .filter((titre) => !titre.includes('/'))
    .slice(0, nombre)
    .map((titre) => ({ titre, langue }));
}

/** Le livre prêt à importer : fiche et chapitres. */
export async function preparer(livre, journal = () => {}) {
  const { titre, html } = await lirePage(livre.langue, livre.titre);
  const { auteur, annee, editeur } = metadonnees(html);
  const liste = sousPages(html, titre);
  const taille = { octets: 0 };
  let chapitres;
  if (liste.length > 0) {
    chapitres = [];
    for (const sous of liste) {
      if (taille.octets > TAILLE_MAX_FICHIER) throw new Error('texte de plus de 2 Mo : livre écarté');
      journal(`  lecture de « ${sous.page} »`);
      chapitres.push(...await chapitresSous(livre.langue, sous, 1, taille, journal));
    }
    chapitres = chapitres.filter((c) => compterMots(c.texte) > 0);
  } else {
    // Un texte sur une seule page : ses intertitres font les chapitres.
    const texte = htmlVersTexte(html, { titres: true });
    const parTitres = texte.split(/^## /m).slice(1).map((bloc) => {
      const [premiere, ...reste] = bloc.split('\n');
      return { titre: premiere.trim(), texte: reste.join('\n').trim() };
    }).filter((c) => compterMots(c.texte) > 0);
    chapitres = parTitres.length >= 2 ? parTitres : chapitresDe(texte.replace(/^## .*$/gm, ''));
  }
  if (chapitres.length === 1 && compterMots(chapitres[0].texte) > 6000) {
    chapitres = decouperEnParties(chapitres[0].texte);
  }
  const adresse = `https://${livre.langue}.wikisource.org/wiki/${encodeURIComponent(titre.replace(/ /g, '_'))}`;
  return {
    titre: raccourcir(titre, 200),
    auteur: auteur ?? 'Anonyme',
    annee,
    langue: livre.langue,
    source: `Texte du domaine public issu de Wikisource : ${adresse}`,
    resume: raccourcir(`Texte du domaine public, issu de Wikisource${editeur ? ` (édition ${editeur}`
      + `${annee ? `, ${annee}` : ''})` : ''}, importé automatiquement par MOZART Lecture.`, 2000),
    chapitres,
  };
}

export const decrire = (livre) => `Wikisource (${livre.langue}) · « ${livre.titre} »`;
