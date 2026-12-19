#!/usr/bin/env node
// Passerelle simulée de MOZART Lecture : une seule application, en mémoire, qui respecte
// docs/contrats/api.md. Elle sert à développer l'interface (partie 6) avant les services,
// et à voir la recette réussir. Elle ne remplace aucun service : tout est perdu à l'arrêt.
//
// Usage, depuis la racine du dépôt :
//   node --env-file-if-exists=.env scripts/passerelle-simulee.mjs
// Variables : PORT (8080), ENSEIGNANT_EMAIL, ENSEIGNANT_MOT_DE_PASSE, DELAI_TRAITEMENT_MS (2000).
// Aucune dépendance : Node.js 22 ou plus.

import { createServer } from 'node:http';
import {
  generateKeyPairSync, randomBytes, randomUUID, scryptSync, sign, timingSafeEqual, verify,
} from 'node:crypto';

const PORT = Number(process.env.PORT ?? 8080);
const DELAI_TRAITEMENT_MS = Number(process.env.DELAI_TRAITEMENT_MS ?? 2000);
const TAILLE_MAX_FICHIER = 2 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const ID_MONGO = /^[0-9a-f]{24}$/;
const REQUEST_ID = /^[\w-]{1,128}$/;
const TITRES = {
  400: 'Requête invalide', 401: 'Authentification requise', 403: 'Accès refusé',
  404: 'Ressource introuvable', 409: 'Conflit', 413: 'Contenu trop volumineux',
  416: 'Plage non satisfiable', 500: 'Erreur interne',
};

class ErreurHttp extends Error {
  constructor(statut, detail) {
    super(detail);
    this.statut = statut;
  }
}

const maintenant = () => new Date().toISOString();
const idMongo = () => randomBytes(12).toString('hex');
const compterMots = (texte) => texte.split(/\s+/).filter(Boolean).length;

// ---------------------------------------------------------------------------------------
// Jetons JWT RS256 et mots de passe, avec la seule bibliothèque standard

const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const KID = randomUUID();
const base64url = (objet) => Buffer.from(JSON.stringify(objet)).toString('base64url');

function emettreJeton(utilisateur) {
  const iat = Math.floor(Date.now() / 1000);
  const entete = base64url({ alg: 'RS256', typ: 'JWT', kid: KID });
  const charge = base64url({
    iss: 'mozart-auth', aud: 'mozart', sub: utilisateur.id, role: utilisateur.role,
    nom: utilisateur.nom, iat, exp: iat + 3600,
  });
  const signature = sign('sha256', Buffer.from(`${entete}.${charge}`), privateKey);
  return `${entete}.${charge}.${signature.toString('base64url')}`;
}

function verifierJeton(jeton) {
  const [entete, charge, signature, ...reste] = jeton.split('.');
  if (!signature || reste.length > 0) return null;
  try {
    const { alg, kid } = JSON.parse(Buffer.from(entete, 'base64url').toString('utf8'));
    if (alg !== 'RS256' || kid !== KID) return null; // jamais l'algorithme choisi par le client
    const valide = verify('sha256', Buffer.from(`${entete}.${charge}`), publicKey,
      Buffer.from(signature, 'base64url'));
    const c = JSON.parse(Buffer.from(charge, 'base64url').toString('utf8'));
    const actif = c.exp > Date.now() / 1000 && c.iss === 'mozart-auth' && c.aud === 'mozart';
    return valide && actif ? c : null;
  } catch {
    return null;
  }
}

function hacher(motDePasse) {
  const sel = randomBytes(16);
  return { sel, empreinte: scryptSync(motDePasse, sel, 32) };
}

const motDePasseValide = (u, motDePasse) =>
  timingSafeEqual(scryptSync(motDePasse, u.sel, 32), u.empreinte);

// ---------------------------------------------------------------------------------------
// Données en mémoire

const utilisateurs = new Map(); // id -> utilisateur
const livres = new Map(); // id -> livre
const chapitres = new Map(); // livreId -> liste de chapitres
const requetes = new Map(); // id -> demande
const resultats = new Map(); // id -> résultat
const medias = new Map(); // id -> octets WAV
let sequence = 0;

const publicUtilisateur = ({ id, email, nom, role }) => ({ id, email, nom, role });
const publicRequete = ({ utilisateurId, cle, ordre, ...r }) => r;

function creerUtilisateur(email, motDePasse, nom, role) {
  const u = { id: randomUUID(), email: email.toLowerCase(), nom, role, ...hacher(motDePasse) };
  utilisateurs.set(u.id, u);
  return u;
}

function decouper(texte) {
  const lignes = texte.replace(/^﻿/, '').split(/\r?\n/);
  const morceaux = [];
  for (const ligne of lignes) {
    if (ligne.startsWith('## ')) morceaux.push({ titre: ligne.slice(3).trim(), lignes: [] });
    else morceaux.at(-1)?.lignes.push(ligne); // le texte avant le premier « ## » est ignoré
  }
  if (morceaux.length === 0) morceaux.push({ titre: 'Texte intégral', lignes });
  return morceaux.map((m, i) => {
    const texteChapitre = m.lignes.join('\n').trim();
    return {
      numero: i + 1, titre: m.titre || `Chapitre ${i + 1}`, texte: texteChapitre,
      nbMots: compterMots(texteChapitre),
    };
  });
}

function creerLivre({ titre, auteur, annee = null, langue, resume = null }) {
  const date = maintenant();
  const livre = {
    id: randomUUID(), titre, auteur, annee, langue, resume, statut: 'brouillon',
    nbChapitres: 0, nbMots: 0, creeLe: date, majLe: date,
  };
  livres.set(livre.id, livre);
  return livre;
}

function enregistrerContenu(livreId, liste) {
  chapitres.set(livreId, liste);
  const nbMots = liste.reduce((total, c) => total + c.nbMots, 0);
  // Simule l'événement contenu.importe : le catalogue est mis à jour un peu plus tard.
  setTimeout(() => {
    const livre = livres.get(livreId); // un livreId inconnu est ignoré, comme le fait catalogue
    if (livre) {
      Object.assign(livre, {
        statut: 'disponible', nbChapitres: liste.length, nbMots, majLe: maintenant(),
      });
    }
  }, 800);
  return { livreId, nbChapitres: liste.length, nbMots };
}

// ---------------------------------------------------------------------------------------
// Traitement simulé : résumé extractif et « audio » fait de notes, une par mot

const MOTS_VIDES = new Set(('alors au aux avec ce ces dans de des du elle elles en est et il ils '
  + 'la le les leur leurs mais ne on ou par pas pour qu que qui sa se ses son sur un une y '
  + 'a an and are as at by for from her his in is it of on she that the their to was with')
  .split(' '));

function resumer(texte) {
  const phrases = (texte.match(/[^.!?]+[.!?]+["»)]?/g) ?? [texte])
    .map((p) => p.replace(/\s+/g, ' ').trim());
  const mots = (p) => p.toLowerCase().match(/\p{L}+/gu)?.filter((m) => !MOTS_VIDES.has(m)) ?? [];
  const frequences = new Map();
  for (const m of mots(texte)) frequences.set(m, (frequences.get(m) ?? 0) + 1);
  const score = (p) => mots(p).reduce((s, m) => s + frequences.get(m), 0) / (mots(p).length || 1);
  const garder = Math.max(1, Math.round(phrases.length / 3));
  const choisies = phrases.map((p, i) => ({ p, i, s: score(p) }))
    .sort((a, b) => b.s - a.s).slice(0, garder).sort((a, b) => a.i - b.i);
  return choisies.map((c) => c.p).join(' ');
}

function genererWav(texte) {
  const frequence = 8000;
  const mots = texte.split(/\s+/).filter(Boolean).slice(0, 40);
  const note = Math.round(0.12 * frequence);
  const pas = note + Math.round(0.05 * frequence);
  const echantillons = new Int16Array(Math.max(1, mots.length) * pas);
  mots.forEach((mot, i) => {
    const hauteur = 330 + (mot.length % 8) * 55;
    for (let j = 0; j < note; j += 1) {
      const enveloppe = Math.min(1, j / 80, (note - j) / 80);
      echantillons[i * pas + j] = Math.round(
        8000 * enveloppe * Math.sin((2 * Math.PI * hauteur * j) / frequence));
    }
  });
  const donnees = Buffer.from(echantillons.buffer);
  const entete = Buffer.alloc(44);
  entete.write('RIFF', 0, 'latin1');
  entete.writeUInt32LE(36 + donnees.length, 4);
  entete.write('WAVEfmt ', 8, 'latin1');
  entete.writeUInt32LE(16, 16); // taille du bloc fmt
  entete.writeUInt16LE(1, 20); // PCM
  entete.writeUInt16LE(1, 22); // mono
  entete.writeUInt32LE(frequence, 24);
  entete.writeUInt32LE(frequence * 2, 28); // octets par seconde
  entete.writeUInt16LE(2, 32); // octets par échantillon
  entete.writeUInt16LE(16, 34); // bits par échantillon
  entete.write('data', 36, 'latin1');
  entete.writeUInt32LE(donnees.length, 40);
  return Buffer.concat([entete, donnees]);
}

function changerStatut(demande, statut, champs = {}) {
  Object.assign(demande, { statut, ...champs, majLe: maintenant() });
}

function traiter(demande) {
  setTimeout(() => changerStatut(demande, 'en_cours'), Math.min(500, DELAI_TRAITEMENT_MS / 2));
  setTimeout(() => {
    const chapitre = chapitres.get(demande.livreId)?.find((c) => c.numero === demande.chapitre);
    if (!chapitre) {
      changerStatut(demande, 'echec', { erreur: 'Chapitre introuvable.' });
      return;
    }
    const resultat = {
      id: idMongo(), requeteId: demande.id, livreId: demande.livreId,
      chapitre: demande.chapitre, type: demande.type, creeLe: maintenant(),
    };
    if (demande.type === 'RESUME') {
      resultat.texte = resumer(chapitre.texte);
    } else {
      resultat.mediaId = idMongo();
      medias.set(resultat.mediaId, genererWav(chapitre.texte));
    }
    resultats.set(resultat.id, resultat);
    changerStatut(demande, 'termine', { resultatId: resultat.id });
  }, DELAI_TRAITEMENT_MS);
}

// ---------------------------------------------------------------------------------------
// Validation des entrées

const texteValide = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;

function exiger(condition, detail) {
  if (!condition) throw new ErreurHttp(400, detail);
}

function entier(valeur, defaut, min, max, nom) {
  if (valeur === null) return defaut;
  const n = Number(valeur);
  exiger(Number.isInteger(n) && n >= min && n <= max, `« ${nom} » : entier de ${min} à ${max}.`);
  return n;
}

async function lireCorps(req, limite) {
  const morceaux = [];
  let taille = 0;
  for await (const morceau of req) {
    taille += morceau.length;
    if (taille > limite) throw new ErreurHttp(413, `Le corps dépasse ${limite} octets.`);
    morceaux.push(morceau);
  }
  return Buffer.concat(morceaux);
}

async function lireJson(req) {
  try {
    const objet = JSON.parse((await lireCorps(req, 64 * 1024)).toString('utf8'));
    exiger(objet && typeof objet === 'object' && !Array.isArray(objet), 'Objet JSON attendu.');
    return objet;
  } catch (erreur) {
    if (erreur instanceof ErreurHttp) throw erreur;
    throw new ErreurHttp(400, 'Le corps n\'est pas un JSON valide.');
  }
}

// ---------------------------------------------------------------------------------------
// Routes du contrat

function trouverLivre(id) {
  const livre = livres.get(id);
  if (!livre) throw new ErreurHttp(404, `Aucun livre ${id}.`);
  return livre;
}

const routes = [
  ['GET', /^\/sante\/vivant$/, null, () => [200, { statut: 'vivant' }]],
  ['GET', /^\/sante\/pret$/, null, () => [200, { statut: 'pret' }]],

  ['POST', /^\/api\/v1\/auth\/inscription$/, null, async ({ req }) => {
    const { email, motDePasse, nom } = await lireJson(req);
    exiger(typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
      '« email » invalide.');
    exiger(typeof motDePasse === 'string' && motDePasse.length >= 8 && motDePasse.length <= 128,
      '« motDePasse » : 8 caractères au moins.');
    exiger(texteValide(nom, 100), '« nom » obligatoire (100 caractères au plus).');
    const existe = [...utilisateurs.values()].some((u) => u.email === email.toLowerCase());
    if (existe) throw new ErreurHttp(409, 'Un compte existe déjà avec cette adresse.');
    return [201, publicUtilisateur(creerUtilisateur(email, motDePasse, nom.trim(), 'etudiant'))];
  }],

  ['POST', /^\/api\/v1\/auth\/connexion$/, null, async ({ req }) => {
    const { email, motDePasse } = await lireJson(req);
    exiger(typeof email === 'string' && typeof motDePasse === 'string',
      '« email » et « motDePasse » obligatoires.');
    const u = [...utilisateurs.values()].find((x) => x.email === email.toLowerCase());
    if (!u || !motDePasseValide(u, motDePasse)) {
      throw new ErreurHttp(401, 'Adresse ou mot de passe incorrect.'); // sans dire lequel
    }
    return [200, { jeton: emettreJeton(u), expireDans: 3600, utilisateur: publicUtilisateur(u) }];
  }],

  ['GET', /^\/api\/v1\/auth\/moi$/, 'connecte', ({ identite }) =>
    [200, publicUtilisateur(utilisateurs.get(identite.sub))]],

  ['GET', /^\/api\/v1\/livres$/, null, ({ url }) => {
    const p = url.searchParams;
    const page = entier(p.get('page'), 1, 1, 100000, 'page');
    const taille = entier(p.get('taille'), 20, 1, 100, 'taille');
    const q = (p.get('q') ?? '').trim().toLowerCase();
    const langue = p.get('langue');
    const tous = [...livres.values()]
      .filter((l) => l.statut === 'disponible')
      .filter((l) => !q || `${l.titre} ${l.auteur}`.toLowerCase().includes(q))
      .filter((l) => !langue || l.langue === langue)
      .sort((a, b) => a.titre.localeCompare(b.titre, 'fr'));
    const elements = tous.slice((page - 1) * taille, page * taille);
    return [200, { elements, total: tous.length, page, taille }];
  }],

  ['POST', /^\/api\/v1\/livres$/, 'enseignant', async ({ req }) => {
    const corps = await lireJson(req);
    exiger(texteValide(corps.titre, 200), '« titre » obligatoire (200 caractères au plus).');
    exiger(texteValide(corps.auteur, 200), '« auteur » obligatoire (200 caractères au plus).');
    exiger(/^[a-z]{2}$/.test(corps.langue ?? ''), '« langue » : code ISO 639-1 (fr, en...).');
    exiger(corps.annee === undefined || corps.annee === null || Number.isInteger(corps.annee),
      '« annee » : entier.');
    exiger(corps.resume === undefined || corps.resume === null || texteValide(corps.resume, 2000),
      '« resume » : 2 000 caractères au plus.');
    return [201, creerLivre({ ...corps, titre: corps.titre.trim(), auteur: corps.auteur.trim() })];
  }],

  ['GET', /^\/api\/v1\/livres\/([^/]+)$/, null, ({ params: [id] }) => [200, trouverLivre(id)]],

  ['PUT', /^\/api\/v1\/livres\/([^/]+)\/contenu$/, 'enseignant', async ({ req, params: [id] }) => {
    exiger(UUID.test(id), 'Identifiant de livre invalide.'); // contenu ne connaît pas le catalogue
    const corps = await lireCorps(req, TAILLE_MAX_FICHIER + 64 * 1024);
    let fichier;
    try {
      const type = req.headers['content-type'] ?? '';
      fichier = (await new Response(corps, { headers: { 'content-type': type } }).formData())
        .get('fichier');
    } catch {
      throw new ErreurHttp(400, 'Formulaire multipart/form-data attendu.');
    }
    exiger(fichier instanceof Blob, 'Champ « fichier » manquant.');
    if (fichier.size > TAILLE_MAX_FICHIER) throw new ErreurHttp(413, 'Fichier de plus de 2 Mo.');
    let texte;
    try {
      texte = new TextDecoder('utf-8', { fatal: true }).decode(await fichier.arrayBuffer());
    } catch {
      throw new ErreurHttp(400, 'Le fichier doit être du texte en UTF-8.');
    }
    const liste = decouper(texte);
    exiger(liste.some((c) => c.nbMots > 0), 'Le fichier ne contient aucun texte.');
    return [202, enregistrerContenu(id, liste)];
  }],

  ['GET', /^\/api\/v1\/livres\/([^/]+)\/chapitres$/, null, ({ params: [id] }) => [200,
    (chapitres.get(id) ?? []).map(({ numero, titre, nbMots }) => ({ numero, titre, nbMots }))]],

  ['GET', /^\/api\/v1\/livres\/([^/]+)\/chapitres\/(\d+)$/, 'connecte', ({ params: [id, n] }) => {
    const c = chapitres.get(id)?.find((x) => x.numero === Number(n));
    if (!c) throw new ErreurHttp(404, `Aucun chapitre ${n} pour le livre ${id}.`);
    return [200, { livreId: id, ...c }];
  }],

  ['GET', /^\/api\/v1\/resultats\/([^/]+)$/, 'connecte', ({ params: [id] }) => {
    const r = resultats.get(id);
    if (!r) throw new ErreurHttp(404, `Aucun résultat ${id}.`);
    return [200, r];
  }],

  ['GET', /^\/api\/v1\/medias\/([^/]+)$/, 'connecte', ({ req, res, params: [id] }) => {
    const octets = ID_MONGO.test(id) ? medias.get(id) : undefined;
    if (!octets) throw new ErreurHttp(404, `Aucun média ${id}.`);
    const total = octets.length;
    res.setHeader('accept-ranges', 'bytes');
    res.setHeader('content-type', 'audio/wav');
    const m = /^bytes=(\d*)-(\d*)$/.exec((req.headers.range ?? '').trim());
    if (!m || (m[1] === '' && m[2] === '')) { // pas de plage, ou plage illisible : tout
      res.setHeader('content-length', total);
      res.writeHead(200).end(octets);
      return null;
    }
    const debut = m[1] === '' ? Math.max(0, total - Number(m[2])) : Number(m[1]);
    const fin = m[1] === '' || m[2] === '' ? total - 1 : Math.min(Number(m[2]), total - 1);
    if (debut >= total || debut > fin) {
      res.setHeader('content-range', `bytes */${total}`);
      throw new ErreurHttp(416, `Plage hors du fichier de ${total} octets.`);
    }
    res.setHeader('content-range', `bytes ${debut}-${fin}/${total}`);
    res.setHeader('content-length', fin - debut + 1);
    res.writeHead(206).end(octets.subarray(debut, fin + 1));
    return null;
  }],

  ['POST', /^\/api\/v1\/requetes$/, 'connecte', async ({ req, res, identite }) => {
    const { livreId, chapitre, type } = await lireJson(req);
    exiger(typeof livreId === 'string' && UUID.test(livreId), '« livreId » : UUID attendu.');
    exiger(Number.isInteger(chapitre) && chapitre >= 1, '« chapitre » : entier >= 1.');
    exiger(['RESUME', 'AUDIO'].includes(type), '« type » : RESUME ou AUDIO.');
    const cle = req.headers['idempotency-key'] ?? null;
    exiger(cle === null || (cle.length > 0 && cle.length <= 200), 'Idempotency-Key invalide.');
    const existante = cle && [...requetes.values()]
      .find((r) => r.utilisateurId === identite.sub && r.cle === cle);
    if (existante) return [200, publicRequete(existante)];
    const date = maintenant();
    const demande = {
      id: randomUUID(), livreId, chapitre, type, statut: 'en_attente', resultatId: null,
      erreur: null, creeLe: date, majLe: date, utilisateurId: identite.sub, cle,
      ordre: (sequence += 1),
    };
    requetes.set(demande.id, demande);
    traiter(demande);
    res.setHeader('location', `/api/v1/requetes/${demande.id}`);
    return [202, publicRequete(demande)];
  }],

  ['GET', /^\/api\/v1\/requetes$/, 'connecte', ({ identite }) => [200, [...requetes.values()]
    .filter((r) => r.utilisateurId === identite.sub)
    .sort((a, b) => b.ordre - a.ordre).slice(0, 50).map(publicRequete)]],

  ['GET', /^\/api\/v1\/requetes\/([^/]+)$/, 'connecte', ({ identite, params: [id] }) => {
    const r = requetes.get(id);
    if (!r || r.utilisateurId !== identite.sub) throw new ErreurHttp(404, `Aucune demande ${id}.`);
    return [200, publicRequete(r)];
  }],
];

// ---------------------------------------------------------------------------------------
// Serveur : x-request-id, identité, erreurs Problem Details, journal JSON

function identifier(req, acces) {
  const m = /^Bearer\s+(\S+)$/i.exec(req.headers.authorization ?? '');
  const identite = m ? verifierJeton(m[1]) : null;
  if (acces && !identite) throw new ErreurHttp(401, 'Jeton absent, invalide ou expiré.');
  if (acces === 'enseignant' && identite.role !== 'enseignant') {
    throw new ErreurHttp(403, 'Réservé aux enseignants.');
  }
  return identite;
}

const serveur = createServer(async (req, res) => {
  const debut = performance.now();
  const recu = req.headers['x-request-id'];
  const requestId = typeof recu === 'string' && REQUEST_ID.test(recu) ? recu : randomUUID();
  res.setHeader('x-request-id', requestId);
  const url = new URL(req.url, 'http://localhost');
  try {
    const route = routes.find(([m, motif]) => m === req.method && motif.test(url.pathname));
    if (!route) throw new ErreurHttp(404, `Aucune route ${req.method} ${url.pathname}.`);
    const [, motif, acces, action] = route;
    const params = motif.exec(url.pathname).slice(1).map(decodeURIComponent);
    const identite = identifier(req, acces);
    const reponse = await action({ req, res, url, params, identite });
    if (reponse) {
      const [statut, corps] = reponse;
      res.writeHead(statut, { 'content-type': 'application/json; charset=utf-8' })
        .end(JSON.stringify(corps));
    }
  } catch (erreur) {
    const statut = erreur instanceof ErreurHttp ? erreur.statut : 500;
    if (statut === 500) console.error(erreur);
    if (statut === 401) res.setHeader('www-authenticate', 'Bearer');
    res.removeHeader('content-length');
    res.writeHead(statut, { 'content-type': 'application/problem+json; charset=utf-8' })
      .end(JSON.stringify({
        type: 'about:blank', title: TITRES[statut], status: statut,
        detail: statut === 500 ? 'Erreur inattendue.' : erreur.message, instance: url.pathname,
      }));
  }
  console.log(JSON.stringify({
    time: maintenant(), service: 'passerelle-simulee', requestId, methode: req.method,
    chemin: url.pathname, statut: res.statusCode, dureeMs: Math.round(performance.now() - debut),
  }));
});

// ---------------------------------------------------------------------------------------
// Données de démonstration : textes originaux écrits pour l'atelier

const DEMO = [
  {
    titre: 'Le Gardien du phare', auteur: 'Hélène Marceau', annee: 2026, langue: 'fr',
    resume: 'Une gardienne de phare tient le registre de son père. Texte de démonstration.',
    texte: `## La tempête
La tempête se leva au milieu de la nuit. Le vent frappait les volets de la petite maison.
Mathilde monta l'escalier de pierre jusqu'à la lanterne. Elle vérifia la mèche, puis remonta
le mécanisme de rotation. Au loin, un bateau cherchait l'entrée du port. La lumière balaya la
mer, et le bateau changea de cap.
## Le registre
Chaque matin, Mathilde écrivait dans le registre du phare. Elle notait le vent, la houle et
les navires aperçus. Son père avait tenu ce registre pendant quarante ans. Les pages jaunies
racontaient des naufrages évités et des hivers interminables. Mathilde aimait relire les
phrases courtes de son père. Elle y trouvait du courage pour les nuits difficiles.
## La relève
Un jour de printemps, une lettre arriva de la ville. L'administration annonçait
l'électrification du phare. Mathilde comprit que la lanterne tournerait bientôt sans elle.
Elle rangea le registre dans une caisse de bois. Avant de partir, elle monta une dernière fois
jusqu'à la lumière. La mer était calme, et le port dormait.`,
  },
  {
    titre: 'Carnets d\'un herboriste', auteur: 'Paul Délignon', annee: 2025, langue: 'fr',
    resume: 'Un herboriste de village note ses jardins et ses remèdes. Texte de démonstration.',
    texte: `## Le jardin
Le jardin s'étend derrière la pharmacie du village. On y cultive la sauge, le thym et la
mélisse. L'herboriste y passe chaque matin avant d'ouvrir sa boutique. Il observe les
feuilles et note leur couleur dans son carnet. Les enfants du village viennent parfois
l'aider à arroser.
## Les remèdes
L'herboriste prépare des tisanes pour les nuits agitées. Il mélange la camomille et le
tilleul dans de grands bocaux. Chaque bocal porte une étiquette écrite à la main. Les clients
racontent leurs soucis en attendant leur sachet. L'herboriste écoute plus qu'il ne parle. Il
dit souvent qu'une bonne tisane commence par une bonne conversation.
## L'hiver
En hiver, le jardin se repose sous la neige. L'herboriste trie les graines récoltées pendant
l'été. Il les range dans des enveloppes datées. Le soir, il recopie ses notes dans un grand
cahier relié. Il espère qu'un apprenti reprendra un jour la boutique.`,
  },
  {
    titre: 'Letters from the Harbour', auteur: 'Ada Whitcombe', annee: 2024, langue: 'en',
    resume: 'A young teacher writes home from a harbour town. Demonstration text.',
    texte: `## Arrival
Ada arrived at the harbour town on a grey afternoon. The fishing boats were coming home with
empty nets. She rented a small room above the bakery. From her window she could see the
lighthouse and the old customs house. That evening she wrote her first letter home.
## The Market
Every Saturday the market filled the square with noise and colour. Ada bought apples from a
woman who sang while she worked. The bookseller kept a table of second-hand atlases. Ada
spent hours turning the pages of distant coastlines. She began to draw her own map of the town.
## Departure
Autumn came, and with it a letter offering Ada a teaching post. She packed her maps and her
unfinished drawings. The baker gave her a loaf wrapped in paper for the journey. On the quay,
the fishermen waved their caps. Ada promised to write, and she kept her promise.`,
  },
];

for (const { texte, ...fiche } of DEMO) {
  const livre = creerLivre(fiche);
  const liste = decouper(texte);
  chapitres.set(livre.id, liste);
  Object.assign(livre, {
    statut: 'disponible', nbChapitres: liste.length,
    nbMots: liste.reduce((total, c) => total + c.nbMots, 0),
  });
}

const enseignant = {
  email: process.env.ENSEIGNANT_EMAIL ?? 'enseignant@mozart.local',
  motDePasse: process.env.ENSEIGNANT_MOT_DE_PASSE ?? 'enseignant-demo',
};
creerUtilisateur(enseignant.email, enseignant.motDePasse, 'Enseignant MOZART', 'enseignant');

serveur.listen(PORT, '127.0.0.1', () => {
  const secret = process.env.ENSEIGNANT_MOT_DE_PASSE ? 'celui de .env' : enseignant.motDePasse;
  console.log(`Passerelle simulée de MOZART sur http://localhost:${PORT} (arrêt : Ctrl+C)`);
  console.log(`${livres.size} livres de démonstration ; compte enseignant : ${enseignant.email},`
    + ` mot de passe ${secret}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => serveur.close(() => process.exit(0)));
}
