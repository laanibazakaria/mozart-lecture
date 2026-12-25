// Source Project Gutenberg. Le catalogue vient de Gutendex (API JSON du catalogue, triée par
// popularité) ou, s'il ne répond pas, du catalogue hors ligne que Gutenberg publie chaque
// jour (pg_catalog.csv, versé au domaine public). Le texte vient d'un miroir officiel. Le site
// www.gutenberg.org est réservé aux humains et bloque les robots
// (https://www.gutenberg.org/policy/robot_access.html) : on n'y va pas, et on attend
// 2 secondes entre deux téléchargements, comme le demande cette page.

import { readFile, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { pause, telecharger } from './reseau.mjs';
import { auteurLisible, chapitresDe, retirerLicenceGutenberg, titreLisible } from './texte.mjs';

const GUTENDEX = (process.env.GUTENDEX_URL ?? 'https://gutendex.com').replace(/\/+$/, '');
const MIROIR = (process.env.GUTENBERG_MIROIR ?? 'https://gutenberg.pglaf.org').replace(/\/+$/, '');
const PAUSE_MS = 2000;
const CATALOGUE_LOCAL = join(tmpdir(), 'mozart-pg_catalog.csv.gz');
const CATALOGUE_VALIDE_MS = 24 * 3600 * 1000;

/** Lit un CSV (RFC 4180 : guillemets, guillemets doublés, retours à la ligne cités). */
export function* lignesCsv(texte) {
  let champ = '';
  let ligne = [];
  let cite = false;
  for (let i = 0; i < texte.length; i += 1) {
    const c = texte[i];
    if (cite) {
      if (c === '"' && texte[i + 1] === '"') {
        champ += '"';
        i += 1;
      } else if (c === '"') cite = false;
      else champ += c;
    } else if (c === '"') cite = true;
    else if (c === ',') {
      ligne.push(champ);
      champ = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && texte[i + 1] === '\n') i += 1;
      ligne.push(champ);
      yield ligne;
      ligne = [];
      champ = '';
    } else champ += c;
  }
  if (champ || ligne.length) yield [...ligne, champ];
}

/** Les livres du catalogue hors ligne qui répondent aux critères, dans l'ordre des numéros. */
export function filtrerCatalogue(csv, { ids, langue, recherche, sujet, nombre }) {
  const lignes = lignesCsv(csv);
  const entetes = lignes.next().value;
  const col = (nom) => entetes.indexOf(nom);
  const [cId, cType, cTitre, cLangue, cAuteurs, cSujets, cRayons] = ['Text#', 'Type', 'Title',
    'Language', 'Authors', 'Subjects', 'Bookshelves'].map(col);
  const voulus = new Set(ids?.map(String));
  const contient = (texte, mots) => mots.toLocaleLowerCase('fr').split(/\s+/).filter(Boolean)
    .every((mot) => texte.toLocaleLowerCase('fr').includes(mot));
  const livres = [];
  for (const l of lignes) {
    if (livres.length >= nombre) break;
    if (l[cType] !== 'Text') continue;
    if (voulus.size > 0 ? !voulus.has(l[cId]) : langue && !l[cLangue].split('; ').includes(langue)) continue;
    if (recherche && !contient(`${l[cTitre]} ${l[cAuteurs]}`, recherche)) continue;
    if (sujet && !contient(`${l[cSujets]} ${l[cRayons]}`, sujet)) continue;
    livres.push({
      id: Number(l[cId]),
      titre: titreLisible(l[cTitre]),
      auteur: l[cAuteurs] ? auteurLisible(l[cAuteurs]) : 'Anonyme',
      langue: l[cLangue].split('; ')[0] || langue || 'fr',
    });
  }
  return livres;
}

async function catalogueHorsLigne() {
  try {
    const { mtimeMs } = await stat(CATALOGUE_LOCAL);
    if (Date.now() - mtimeMs < CATALOGUE_VALIDE_MS) return gunzipSync(await readFile(CATALOGUE_LOCAL)).toString('utf8');
  } catch {
    // pas encore téléchargé
  }
  console.log(`  téléchargement du catalogue hors ligne (5 Mo environ), gardé un jour dans ${CATALOGUE_LOCAL}`);
  const archive = await telecharger(`${MIROIR}/cache/epub/feeds/pg_catalog.csv.gz`, { octets: true, delai: 300 });
  await writeFile(CATALOGUE_LOCAL, archive);
  return gunzipSync(archive).toString('utf8');
}

async function chercherGutendex({ ids, langue, recherche, sujet, nombre }) {
  const parametres = new URLSearchParams({ copyright: 'false', mime_type: 'text/plain' });
  if (ids?.length) parametres.set('ids', ids.join(','));
  if (langue && !ids?.length) parametres.set('languages', langue);
  if (recherche) parametres.set('search', recherche);
  if (sujet) parametres.set('topic', sujet);
  const livres = [];
  let url = `${GUTENDEX}/books/?${parametres}`;
  while (url && livres.length < nombre) {
    const page = await telecharger(url, { json: true, essais: 2, delai: 30 });
    for (const livre of page.results) {
      if (livre.copyright !== false || livre.media_type !== 'Text') continue;
      livres.push({
        id: livre.id,
        titre: titreLisible(livre.title),
        auteur: livre.authors[0] ? auteurLisible(livre.authors[0].name) : 'Anonyme',
        langue: livre.languages[0] ?? langue ?? 'fr',
      });
    }
    url = page.next;
    if (url) await pause(500);
  }
  return livres.slice(0, nombre);
}

/**
 * Les livres à importer : [{ id, titre, auteur, langue }]. Avec ids, ces livres-là ; sinon
 * les plus téléchargés (Gutendex) qui répondent aux critères, libres de droits.
 */
export async function chercher(criteres) {
  try {
    return await chercherGutendex(criteres);
  } catch (erreur) {
    console.log(`  Gutendex ne répond pas (${erreur.message}) : catalogue hors ligne de Gutenberg`);
    return filtrerCatalogue(await catalogueHorsLigne(), criteres);
  }
}

/** Le livre prêt à importer : fiche et chapitres. */
export async function preparer(livre) {
  const brut = await telecharger(`${MIROIR}/cache/epub/${livre.id}/pg${livre.id}.txt`);
  await pause(PAUSE_MS);
  const chapitres = chapitresDe(retirerLicenceGutenberg(brut));
  return {
    ...livre,
    annee: null, // le catalogue Gutenberg donne la date de mise en ligne, pas d'édition
    source: `Texte du domaine public issu de Project Gutenberg (livre n° ${livre.id}).`,
    resume: `Texte du domaine public, issu de Project Gutenberg (livre n° ${livre.id}), `
      + 'importé automatiquement par MOZART Lecture.',
    chapitres,
  };
}

export const decrire = (livre) => `Gutenberg n° ${livre.id} · « ${livre.titre} », ${livre.auteur}`;
