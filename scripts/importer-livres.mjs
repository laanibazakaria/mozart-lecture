#!/usr/bin/env node
// Enrichit le catalogue de MOZART avec des livres du domaine public, récupérés sur
// Project Gutenberg (catalogue Gutendex, texte brut) ou sur Wikisource (pages HTML).
// Chaque livre est nettoyé, découpé en chapitres (lignes « ## »), puis importé par l'API
// publique, comme le ferait un enseignant : création de la fiche, puis envoi du texte.
//
// Usage, depuis la racine du dépôt (voir node scripts/importer-livres.mjs --aide) :
//   node --env-file-if-exists=.env scripts/importer-livres.mjs gutenberg --langue fr --nombre 5
//   node --env-file-if-exists=.env scripts/importer-livres.mjs wikisource "Candide"
// Variables : MOZART_URL (défaut http://localhost:8080), ENSEIGNANT_EMAIL,
// ENSEIGNANT_MOT_DE_PASSE, et, au besoin, GUTENDEX_URL et GUTENBERG_MIROIR.
// Code de sortie : 0 si tous les livres demandés sont importés (ou déjà présents), 1 sinon.

import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import * as gutenberg from './import-livres/gutenberg.mjs';
import { client, ErreurMozart } from './import-livres/mozart.mjs';
import { compterMots, construireFichier, TAILLE_MAX_FICHIER, tailleOctets } from './import-livres/texte.mjs';
import * as wikisource from './import-livres/wikisource.mjs';

const AIDE = `Importe dans MOZART des livres du domaine public.

  node --env-file-if-exists=.env scripts/importer-livres.mjs <source> [options] [titres...]

Sources :
  gutenberg    Project Gutenberg : les livres les plus téléchargés qui répondent aux critères.
  wikisource   Wikisource : les titres donnés, ou les livres d'une catégorie.

Options :
  --langue fr           langue des livres (défaut fr) ; pour Wikisource, le site fr, en...
  --nombre 5            nombre de livres au plus (défaut 5)
  --recherche "hugo"    Gutenberg : mots du titre ou de l'auteur
  --sujet "aventure"    Gutenberg : sujet ou rayon
  --ids 4650,62215      Gutenberg : numéros de livres précis
  --categorie "Romans de Jules Verne"   Wikisource : une catégorie de livres
  --essai               n'importe rien : écrit les fichiers prêts à importer dans --sortie
  --sortie dossier      dossier des fichiers d'essai (défaut : dossier temporaire)
  --aide                cette aide

Exemples :
  ... importer-livres.mjs gutenberg --langue fr --nombre 3
  ... importer-livres.mjs gutenberg --ids 4650,62215
  ... importer-livres.mjs wikisource "Le Tour du monde en quatre-vingts jours" "Candide"
  ... importer-livres.mjs wikisource --categorie "Romans de Jules Verne" --nombre 2 --essai`;

const SOURCES = { gutenberg, wikisource };
const MOTS_MIN_LIVRE = 500; // en dessous, ce n'est pas un livre

function lireOptions() {
  const { values: options, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      langue: { type: 'string', default: 'fr' },
      nombre: { type: 'string', default: '5' },
      recherche: { type: 'string' },
      sujet: { type: 'string' },
      ids: { type: 'string' },
      categorie: { type: 'string' },
      essai: { type: 'boolean', default: false },
      sortie: { type: 'string' },
      aide: { type: 'boolean', default: false },
    },
  });
  const [nomSource, ...titres] = positionals;
  if (options.aide || !nomSource) return { aide: true };
  const source = SOURCES[nomSource];
  if (!source) throw new Error(`source inconnue : « ${nomSource} » (gutenberg ou wikisource)`);
  if (!/^[a-z]{2,3}$/.test(options.langue)) throw new Error('--langue : un code comme fr ou en');
  const nombre = Number(options.nombre);
  if (!Number.isInteger(nombre) || nombre < 1 || nombre > 100) throw new Error('--nombre : de 1 à 100');
  const ids = options.ids?.split(',').map((id) => id.trim()).filter(Boolean) ?? [];
  if (ids.some((id) => !/^\d+$/.test(id))) throw new Error('--ids : des numéros séparés par des virgules');
  if (nomSource === 'wikisource' && titres.length === 0 && !options.categorie) {
    throw new Error('wikisource : donnez des titres ou --categorie');
  }
  if (nomSource === 'gutenberg' && titres.length > 0) {
    throw new Error(`gutenberg : utilisez --recherche "${titres.join(' ')}" plutôt qu'un titre`);
  }
  return {
    nomSource, source, titres, ids, nombre: ids.length || titres.length || nombre,
    langue: options.langue, recherche: options.recherche, sujet: options.sujet,
    categorie: options.categorie, essai: options.essai,
    sortie: options.sortie ?? join(tmpdir(), 'mozart-livres'),
  };
}

const nomDeFichier = (titre) => `${titre.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 80) || 'livre'}.txt`;

async function main() {
  const options = lireOptions();
  if (options.aide) {
    console.log(AIDE);
    return 0;
  }
  const { source, essai } = options;

  let mozart = null;
  if (!essai) {
    const base = process.env.MOZART_URL ?? 'http://localhost:8080';
    const email = process.env.ENSEIGNANT_EMAIL ?? 'enseignant@mozart.local';
    mozart = client(base);
    await mozart.connecter(email, process.env.ENSEIGNANT_MOT_DE_PASSE ?? 'enseignant-demo');
    console.log(`Connecté à ${base} en tant que ${email}.`);
  } else {
    await mkdir(options.sortie, { recursive: true });
    console.log(`Essai : rien n'est importé ; les fichiers vont dans ${options.sortie}`);
  }

  console.log(`Recherche des livres sur ${options.nomSource}…`);
  const livres = await source.chercher(options);
  if (livres.length === 0) {
    console.log('Aucun livre ne répond à ces critères.');
    return 1;
  }
  console.log(`${livres.length} livre(s) à traiter.\n`);

  const bilan = { importes: 0, presents: 0, echecs: 0 };
  for (const [i, trouve] of livres.entries()) {
    console.log(`[${i + 1}/${livres.length}] ${source.decrire(trouve)}`);
    try {
      // Gutenberg connaît la fiche avant le téléchargement : on évite de télécharger un doublon.
      if (mozart && trouve.auteur && (await mozart.doublon(trouve))) {
        console.log('  déjà dans le catalogue : ignoré\n');
        bilan.presents += 1;
        continue;
      }
      const livre = await source.preparer(trouve, (ligne) => console.log(ligne));
      if (livre.chapitres.length === 0) throw new Error('aucun texte trouvé');
      const fichier = construireFichier(livre, livre.chapitres);
      const octets = tailleOctets(fichier);
      const mots = livre.chapitres.reduce((total, c) => total + compterMots(c.texte), 0);
      console.log(`  « ${livre.titre} », ${livre.auteur} : ${livre.chapitres.length} chapitres, `
        + `${mots.toLocaleString('fr')} mots, ${(octets / 1024).toFixed(0)} Ko`);
      if (octets > TAILLE_MAX_FICHIER) throw new Error('texte de plus de 2 Mo : livre écarté');
      if (mots < MOTS_MIN_LIVRE) {
        throw new Error(`${mots} mots seulement : page d'homonymie ou sommaire vide, livre écarté`);
      }

      if (essai) {
        const chemin = join(options.sortie, nomDeFichier(livre.titre));
        await writeFile(chemin, fichier, 'utf8');
        console.log(`  écrit : ${chemin}\n`);
        bilan.importes += 1;
        continue;
      }
      if (await mozart.doublon(livre)) {
        console.log('  déjà dans le catalogue : ignoré\n');
        bilan.presents += 1;
        continue;
      }
      const fiche = await mozart.creerLivre(livre);
      const recu = await mozart.importerTexte(fiche.id, fichier, nomDeFichier(livre.titre));
      const statut = await mozart.attendreDisponible(fiche.id);
      console.log(`  importé : livre ${fiche.id}, ${recu.nbChapitres} chapitres, `
        + `${recu.nbMots.toLocaleString('fr')} mots, statut « ${statut} »\n`);
      bilan.importes += 1;
    } catch (erreur) {
      console.log(`  échec : ${erreur.message}\n`);
      bilan.echecs += 1;
      if (erreur instanceof ErreurMozart && /injoignable|: 401 /.test(erreur.message)) break;
    }
  }

  const verbe = essai ? 'préparé(s)' : 'importé(s)';
  console.log(`Bilan : ${bilan.importes} ${verbe}, ${bilan.presents} déjà présent(s), `
    + `${bilan.echecs} échec(s).`);
  return bilan.echecs > 0 ? 1 : 0;
}

try {
  process.exitCode = await main();
} catch (erreur) {
  console.error(`Erreur : ${erreur.message}`);
  process.exitCode = 1;
}
