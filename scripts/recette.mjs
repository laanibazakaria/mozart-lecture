#!/usr/bin/env node
// Recette de bout en bout de MOZART Lecture : vérifie, par la passerelle, que le système
// respecte les contrats de docs/contrats et les exigences du PRD.
//
// Usage, depuis la racine du dépôt :   node --env-file-if-exists=.env scripts/recette.mjs
// Variables : MOZART_URL (défaut http://localhost:8080), ENSEIGNANT_EMAIL,
// ENSEIGNANT_MOT_DE_PASSE (les valeurs de .env, ou celles de la passerelle simulée).
// Code de sortie : 0 si tous les critères sont satisfaits, 1 sinon.

const BASE = (process.env.MOZART_URL ?? 'http://localhost:8080').replace(/\/+$/, '');
const ENSEIGNANT = {
  email: process.env.ENSEIGNANT_EMAIL ?? 'enseignant@mozart.local',
  motDePasse: process.env.ENSEIGNANT_MOT_DE_PASSE ?? 'enseignant-demo',
};
const DELAI_DISPONIBLE_S = 20;
const DELAI_TRAITEMENT_S = 90;
const SUFFIXE = Date.now().toString(36);
const MOT_DE_PASSE = 'Recette-mozart-26';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const ID_MONGO = /^[0-9a-f]{24}$/;

// Livre d'essai : une page de titre (ignorée à l'import), puis trois chapitres.
const CHAPITRES = [
  {
    titre: 'Le départ',
    texte: 'Le train quitte la gare au lever du jour. Les voyageurs rangent leurs valises. '
      + 'Une enfant colle son front contre la vitre froide.',
  },
  {
    titre: 'La traversée',
    texte: 'La plaine défile pendant des heures sous un ciel blanc. '
      + 'Le contrôleur passe dans le couloir et salue chaque voyageur. '
      + 'Un vieil homme raconte à sa voisine les hivers de son enfance. '
      + 'La neige tombait alors si fort que le train restait bloqué des jours entiers. '
      + 'Les voyageurs partageaient le pain et le café pour tenir jusqu\'au dégel. '
      + 'La voisine écoute, puis note le récit dans un petit carnet bleu. '
      + 'Le soir venu, le train ralentit à l\'approche du fleuve.',
  },
  {
    titre: 'L\'arrivée',
    texte: 'Le pont de fer apparaît dans la brume. Les voyageurs se lèvent. '
      + 'Sur le quai, une fanfare joue un air que personne ne reconnaît.',
  },
];
const PHRASE_TEMOIN = 'note le récit dans un petit carnet bleu';
const compterMots = (texte) => texte.split(/\s+/).filter(Boolean).length;
const NB_MOTS = CHAPITRES.reduce((total, c) => total + compterMots(c.texte), 0);
const FICHIER = [
  'LE TRAIN DU MATIN',
  'Texte d\'essai de la recette : cette page de titre doit être ignorée.',
  '',
  ...CHAPITRES.flatMap((c) => [`## ${c.titre}`, c.texte, '']),
].join('\n');

// ---------------------------------------------------------------------------------------
// Outils

class Echec extends Error {}

function verifier(condition, message) {
  if (!condition) throw new Echec(message);
}

async function appel(methode, chemin, { jeton, json, corps, entetes = {} } = {}) {
  const enTetes = { ...entetes };
  if (jeton) enTetes.authorization = `Bearer ${jeton}`;
  let body = corps;
  if (json !== undefined) {
    enTetes['content-type'] = 'application/json';
    body = JSON.stringify(json);
  }
  const debut = performance.now();
  const reponse = await fetch(BASE + chemin, {
    method: methode,
    headers: enTetes,
    body,
    redirect: 'manual',
    signal: AbortSignal.timeout(15_000),
  });
  const octets = Buffer.from(await reponse.arrayBuffer());
  const type = reponse.headers.get('content-type') ?? '';
  let donnees = null;
  if (type.includes('json') && octets.length > 0) {
    try {
      donnees = JSON.parse(octets.toString('utf8'));
    } catch {
      donnees = null;
    }
  }
  const ms = performance.now() - debut;
  return { statut: reponse.status, entetes: reponse.headers, type, donnees, octets, ms };
}

function extrait(rep) {
  if (!/json|text/.test(rep.type)) return `(${rep.octets.length} octets de type ${rep.type})`;
  const texte = rep.octets.toString('utf8').replace(/\s+/g, ' ');
  return texte.length > 160 ? `${texte.slice(0, 160)}…` : texte;
}

function statut(rep, attendu, contexte) {
  verifier(rep.statut === attendu,
    `${contexte} : statut ${attendu} attendu, ${rep.statut} reçu. ${extrait(rep)}`);
}

function probleme(rep, attendu, contexte) {
  statut(rep, attendu, contexte);
  verifier(rep.type.startsWith('application/problem+json'),
    `${contexte} : type application/problem+json attendu, « ${rep.type} » reçu`);
  verifier(rep.donnees?.status === attendu && typeof rep.donnees?.title === 'string',
    `${contexte} : Problem Details sans « status » ${attendu} ou sans « title »`);
}

async function patienter(delaiS, intervalleMs, essai) {
  const fin = Date.now() + delaiS * 1000;
  for (;;) {
    const valeur = await essai();
    if (valeur !== undefined) return valeur;
    if (Date.now() > fin) return undefined;
    await new Promise((resoudre) => setTimeout(resoudre, intervalleMs));
  }
}

function decoderJwt(jeton) {
  const parties = String(jeton).split('.');
  verifier(parties.length === 3, 'le jeton n\'est pas un JWT (trois parties attendues)');
  const lire = (p) => JSON.parse(Buffer.from(p, 'base64url').toString('utf8'));
  return { entete: lire(parties[0]), charge: lire(parties[1]), parties };
}

function multipart(texte) {
  const formulaire = new FormData();
  formulaire.append('fichier', new Blob([texte], { type: 'text/plain' }), 'livre.txt');
  return formulaire;
}

// ---------------------------------------------------------------------------------------
// Critères : identifiant, exigence vérifiée, libellé, critères préalables, vérification.

const ctx = {};
const criteres = [];
const critere = (id, exigence, libelle, apres, verification) =>
  criteres.push({ id, exigence, libelle, apres, verification });

critere('C01', 'ENF-08', 'La passerelle est prête', [], async () => {
  const rep = await appel('GET', '/sante/pret');
  statut(rep, 200, 'GET /sante/pret');
});

critere('C02', 'EF-01', 'Un étudiant crée son compte', ['C01'], async () => {
  ctx.email = `etudiant-${SUFFIXE}@mozart.local`;
  const rep = await appel('POST', '/api/v1/auth/inscription', {
    json: { email: ctx.email, motDePasse: MOT_DE_PASSE, nom: 'Étudiant Recette' },
  });
  statut(rep, 201, 'inscription');
  const u = rep.donnees;
  verifier(UUID.test(u?.id ?? ''), 'inscription : « id » doit être un UUID v4');
  verifier(u.email === ctx.email && u.role === 'etudiant', 'inscription : email ou rôle faux');
  verifier(!('motDePasse' in u) && !rep.octets.includes(MOT_DE_PASSE),
    'inscription : la réponse ne doit jamais contenir le mot de passe');
  ctx.etudiant = u;
});

critere('C03', 'EF-01', 'Une inscription invalide est refusée', ['C02'], async () => {
  const doublon = await appel('POST', '/api/v1/auth/inscription', {
    json: { email: ctx.email, motDePasse: MOT_DE_PASSE, nom: 'Doublon' },
  });
  probleme(doublon, 409, 'adresse déjà utilisée');
  const court = await appel('POST', '/api/v1/auth/inscription', {
    json: { email: `court-${SUFFIXE}@mozart.local`, motDePasse: 'abc', nom: 'Court' },
  });
  probleme(court, 400, 'mot de passe de 3 caractères');
});

critere('C04', 'EF-01', 'L\'étudiant se connecte', ['C02'], async () => {
  const faux = await appel('POST', '/api/v1/auth/connexion', {
    json: { email: ctx.email, motDePasse: 'mauvais-mot-de-passe' },
  });
  probleme(faux, 401, 'connexion avec un mauvais mot de passe');
  const rep = await appel('POST', '/api/v1/auth/connexion', {
    json: { email: ctx.email, motDePasse: MOT_DE_PASSE },
  });
  statut(rep, 200, 'connexion');
  verifier(typeof rep.donnees?.jeton === 'string', 'connexion : « jeton » manquant');
  verifier(rep.donnees.expireDans === 3600, 'connexion : « expireDans » doit valoir 3600');
  verifier(rep.donnees.utilisateur?.id === ctx.etudiant.id, 'connexion : mauvais utilisateur');
  ctx.jeton = rep.donnees.jeton;
});

critere('C05', 'ENF-05', 'Le jeton est un JWT RS256 conforme', ['C04'], async () => {
  const { entete, charge } = decoderJwt(ctx.jeton);
  verifier(entete.alg === 'RS256', `algorithme RS256 attendu, « ${entete.alg} » reçu`);
  verifier(typeof entete.kid === 'string', 'en-tête « kid » manquant (rotation des clés)');
  verifier(charge.iss === 'mozart-auth', 'émetteur « mozart-auth » attendu');
  const audiences = [].concat(charge.aud);
  verifier(audiences.includes('mozart'), 'audience « mozart » attendue');
  verifier(charge.sub === ctx.etudiant.id && charge.role === 'etudiant', 'sub ou role faux');
  verifier(charge.exp - charge.iat === 3600, 'durée de vie de 3 600 s attendue');
});

critere('C06', 'EF-01', 'La session est vérifiée par la passerelle', ['C05'], async () => {
  const moi = await appel('GET', '/api/v1/auth/moi', { jeton: ctx.jeton });
  statut(moi, 200, 'GET /auth/moi');
  verifier(moi.donnees?.id === ctx.etudiant.id, 'GET /auth/moi : mauvais utilisateur');
  probleme(await appel('GET', '/api/v1/auth/moi'), 401, 'GET /auth/moi sans jeton');
  // Jeton falsifié : on se donne le rôle enseignant sans pouvoir le signer.
  const { charge, parties } = decoderJwt(ctx.jeton);
  const falsifie = Buffer.from(JSON.stringify({ ...charge, role: 'enseignant' }))
    .toString('base64url');
  const rep = await appel('GET', '/api/v1/auth/moi', {
    jeton: `${parties[0]}.${falsifie}.${parties[2]}`,
  });
  probleme(rep, 401, 'GET /auth/moi avec un jeton falsifié');
});

critere('C07', 'ENF-06', 'Les rôles sont appliqués', ['C04'], async () => {
  const rep = await appel('POST', '/api/v1/auth/connexion', { json: ENSEIGNANT });
  statut(rep, 200, `connexion de l'enseignant ${ENSEIGNANT.email} (voir .env)`);
  verifier(rep.donnees.utilisateur?.role === 'enseignant', 'le compte doit être enseignant');
  ctx.jetonEnseignant = rep.donnees.jeton;
  const interdit = await appel('POST', '/api/v1/livres', {
    jeton: ctx.jeton,
    json: { titre: 'Interdit', auteur: 'Étudiant', langue: 'fr' },
  });
  probleme(interdit, 403, 'création d\'un livre par un étudiant');
});

critere('C08', 'EF-07', 'L\'enseignant crée une fiche en brouillon', ['C07'], async () => {
  ctx.titre = `Recette ${SUFFIXE}`;
  const rep = await appel('POST', '/api/v1/livres', {
    jeton: ctx.jetonEnseignant,
    json: {
      titre: ctx.titre, auteur: 'Équipe MOZART', annee: 2026, langue: 'fr',
      resume: 'Livre créé par la recette automatique.',
    },
  });
  statut(rep, 201, 'création d\'un livre');
  verifier(UUID.test(rep.donnees?.id ?? ''), 'création : « id » doit être un UUID v4');
  verifier(rep.donnees.statut === 'brouillon', 'un nouveau livre doit être « brouillon »');
  ctx.livreId = rep.donnees.id;
  const liste = await appel('GET', `/api/v1/livres?q=${encodeURIComponent(ctx.titre)}`);
  statut(liste, 200, 'recherche');
  verifier(!liste.donnees.elements.some((l) => l.id === ctx.livreId),
    'un brouillon ne doit pas apparaître dans le catalogue');
  const fiche = await appel('GET', `/api/v1/livres/${ctx.livreId}`);
  statut(fiche, 200, 'lecture de la fiche du brouillon');
});

critere('C09', 'EF-07', 'L\'enseignant importe le texte du livre', ['C08'], async () => {
  const rep = await appel('PUT', `/api/v1/livres/${ctx.livreId}/contenu`, {
    jeton: ctx.jetonEnseignant,
    corps: multipart(FICHIER),
  });
  statut(rep, 202, 'import du contenu');
  const attendu = { livreId: ctx.livreId, nbChapitres: CHAPITRES.length, nbMots: NB_MOTS };
  for (const [cle, valeur] of Object.entries(attendu)) {
    verifier(rep.donnees?.[cle] === valeur,
      `import : « ${cle} » doit valoir ${valeur}, reçu ${rep.donnees?.[cle]}`);
  }
});

critere('C10', 'EF-07', 'Le livre devient disponible (événement)', ['C09'], async () => {
  const livre = await patienter(DELAI_DISPONIBLE_S, 500, async () => {
    const rep = await appel('GET', `/api/v1/livres/${ctx.livreId}`);
    return rep.donnees?.statut === 'disponible' ? rep.donnees : undefined;
  });
  verifier(livre, `livre toujours « brouillon » après ${DELAI_DISPONIBLE_S} s : `
    + 'contenu publie-t-il mozart.contenu.importe, et catalogue le consomme-t-il ?');
  verifier(livre.nbChapitres === CHAPITRES.length && livre.nbMots === NB_MOTS,
    'catalogue : nbChapitres ou nbMots ne reprennent pas l\'événement');
});

critere('C11', 'EF-02', 'La recherche, le filtre et la pagination', ['C10'], async () => {
  const q = encodeURIComponent(ctx.titre.toUpperCase());
  const rep = await appel('GET', `/api/v1/livres?q=${q}&langue=fr&page=1&taille=1`);
  statut(rep, 200, 'recherche');
  const page = rep.donnees;
  verifier(page.elements?.some((l) => l.id === ctx.livreId),
    'la recherche doit ignorer la casse et trouver le livre');
  verifier(page.elements.length <= 1 && page.page === 1 && page.taille === 1 && page.total >= 1,
    'pagination : « elements », « page », « taille » et « total » attendus');
  const autre = await appel('GET', `/api/v1/livres?q=${q}&langue=en`);
  verifier(!autre.donnees?.elements?.some((l) => l.id === ctx.livreId),
    'le filtre de langue doit exclure ce livre français');
  probleme(await appel('GET', '/api/v1/livres?taille=500'), 400, 'taille de page de 500');
});

critere('C12', 'EF-03', 'Les chapitres sont listés sans connexion', ['C10'], async () => {
  const rep = await appel('GET', `/api/v1/livres/${ctx.livreId}/chapitres`);
  statut(rep, 200, 'liste des chapitres');
  verifier(Array.isArray(rep.donnees) && rep.donnees.length === CHAPITRES.length,
    `${CHAPITRES.length} chapitres attendus (la page de titre est ignorée)`);
  rep.donnees.forEach((c, i) => {
    verifier(c.numero === i + 1 && c.titre === CHAPITRES[i].titre,
      `chapitre ${i + 1} : numéro ou titre faux (« ${c.titre} »)`);
    verifier(c.nbMots === compterMots(CHAPITRES[i].texte), `chapitre ${i + 1} : nbMots faux`);
  });
});

critere('C13', 'EF-04', 'Un étudiant connecté lit un chapitre', ['C12'], async () => {
  const chemin = `/api/v1/livres/${ctx.livreId}/chapitres/2`;
  probleme(await appel('GET', chemin), 401, 'lecture sans jeton');
  const rep = await appel('GET', chemin, { jeton: ctx.jeton });
  statut(rep, 200, 'lecture du chapitre 2');
  verifier(rep.donnees?.livreId === ctx.livreId && rep.donnees.numero === 2,
    'lecture : livreId ou numero faux');
  verifier(rep.donnees.texte?.includes(PHRASE_TEMOIN), 'lecture : texte du chapitre 2 absent');
  const absent = await appel('GET', `/api/v1/livres/${ctx.livreId}/chapitres/9`, {
    jeton: ctx.jeton,
  });
  probleme(absent, 404, 'chapitre 9 inexistant');
});

critere('C14', 'EF-05', 'Une demande invalide est refusée', ['C04'], async () => {
  const corps = { livreId: ctx.livreId ?? crypto.randomUUID(), chapitre: 2, type: 'RESUME' };
  probleme(await appel('POST', '/api/v1/requetes', { json: corps }), 401, 'demande sans jeton');
  const type = await appel('POST', '/api/v1/requetes', {
    jeton: ctx.jeton, json: { ...corps, type: 'TRADUCTION' },
  });
  probleme(type, 400, 'demande de type TRADUCTION');
  const chapitre = await appel('POST', '/api/v1/requetes', {
    jeton: ctx.jeton, json: { ...corps, chapitre: 0 },
  });
  probleme(chapitre, 400, 'demande pour le chapitre 0');
});

critere('C15', 'EF-05', 'Une demande de résumé est acceptée', ['C13'], async () => {
  ctx.cle = `recette-${SUFFIXE}`;
  const rep = await appel('POST', '/api/v1/requetes', {
    jeton: ctx.jeton,
    json: { livreId: ctx.livreId, chapitre: 2, type: 'RESUME' },
    entetes: { 'idempotency-key': ctx.cle },
  });
  statut(rep, 202, 'demande de résumé');
  verifier(UUID.test(rep.donnees?.id ?? ''), 'demande : « id » doit être un UUID v4');
  verifier(rep.donnees.statut === 'en_attente', 'une nouvelle demande est « en_attente »');
  verifier(rep.entetes.get('location') === `/api/v1/requetes/${rep.donnees.id}`,
    'en-tête Location /api/v1/requetes/{id} attendu');
  ctx.resume = rep.donnees;
});

critere('C16', 'EF-05', 'La même clé d\'idempotence ne crée rien', ['C15'], async () => {
  const rep = await appel('POST', '/api/v1/requetes', {
    jeton: ctx.jeton,
    json: { livreId: ctx.livreId, chapitre: 2, type: 'RESUME' },
    entetes: { 'idempotency-key': ctx.cle },
  });
  statut(rep, 200, 'demande répétée avec la même Idempotency-Key');
  verifier(rep.donnees?.id === ctx.resume.id, 'la même demande doit être renvoyée');
});

critere('C17', 'EF-05', 'Une demande d\'audio est acceptée', ['C13'], async () => {
  const rep = await appel('POST', '/api/v1/requetes', {
    jeton: ctx.jeton,
    json: { livreId: ctx.livreId, chapitre: 1, type: 'AUDIO' },
  });
  statut(rep, 202, 'demande d\'audio');
  ctx.audio = rep.donnees;
});

critere('C18', 'EF-05', 'Les demandes aboutissent, sans recul de statut', ['C15', 'C17'],
  async () => {
    const rang = { en_attente: 0, en_cours: 1, termine: 2, echec: 2 };
    for (const demande of [ctx.resume, ctx.audio]) {
      const vus = [];
      const finale = await patienter(DELAI_TRAITEMENT_S, 400, async () => {
        const rep = await appel('GET', `/api/v1/requetes/${demande.id}`, { jeton: ctx.jeton });
        statut(rep, 200, 'suivi de la demande');
        if (vus.at(-1) !== rep.donnees.statut) vus.push(rep.donnees.statut);
        return rang[rep.donnees.statut] === 2 ? rep.donnees : undefined;
      });
      const suite = vus.join(' → ');
      verifier(finale, `${demande.type} non terminée après ${DELAI_TRAITEMENT_S} s (${suite}) : `
        + 'le relais de l\'outbox et le consommateur de traitement tournent-ils ?');
      verifier(vus.every((s, i) => i === 0 || rang[s] >= rang[vus[i - 1]]),
        `${demande.type} : un statut a reculé (${suite})`);
      verifier(finale.statut === 'termine', `${demande.type} en échec : ${finale.erreur}`);
      verifier(ID_MONGO.test(finale.resultatId ?? ''), `${demande.type} : resultatId attendu`);
      demande.resultatId = finale.resultatId;
    }
  });

critere('C19', 'EF-06', 'Le résumé est disponible', ['C18'], async () => {
  const rep = await appel('GET', `/api/v1/resultats/${ctx.resume.resultatId}`, {
    jeton: ctx.jeton,
  });
  statut(rep, 200, 'lecture du résultat du résumé');
  const r = rep.donnees;
  verifier(r.requeteId === ctx.resume.id && r.type === 'RESUME' && r.chapitre === 2,
    'résultat : requeteId, type ou chapitre faux');
  verifier(typeof r.texte === 'string' && r.texte.trim().length > 0, 'résumé vide');
  verifier(compterMots(r.texte) < compterMots(CHAPITRES[1].texte),
    'le résumé doit être plus court que le chapitre');
});

critere('C20', 'EF-06', 'L\'audio est un fichier WAV', ['C18'], async () => {
  const rep = await appel('GET', `/api/v1/resultats/${ctx.audio.resultatId}`, {
    jeton: ctx.jeton,
  });
  statut(rep, 200, 'lecture du résultat audio');
  verifier(ID_MONGO.test(rep.donnees?.mediaId ?? ''), 'résultat audio : mediaId attendu');
  ctx.mediaId = rep.donnees.mediaId;
  const media = await appel('GET', `/api/v1/medias/${ctx.mediaId}`, { jeton: ctx.jeton });
  statut(media, 200, 'téléchargement de l\'audio');
  verifier(media.type.startsWith('audio/wav'), `type audio/wav attendu, « ${media.type} » reçu`);
  verifier(media.entetes.get('accept-ranges') === 'bytes', 'en-tête Accept-Ranges: bytes attendu');
  verifier(media.octets.subarray(0, 4).toString('latin1') === 'RIFF'
    && media.octets.subarray(8, 12).toString('latin1') === 'WAVE', 'en-tête RIFF/WAVE absent');
  ctx.wav = media.octets;
});

critere('C21', 'EF-06', 'L\'audio se lit par plages d\'octets', ['C20'], async () => {
  const chemin = `/api/v1/medias/${ctx.mediaId}`;
  const total = ctx.wav.length;
  const rep = await appel('GET', chemin, { jeton: ctx.jeton, entetes: { range: 'bytes=0-99' } });
  statut(rep, 206, 'plage bytes=0-99');
  verifier(rep.entetes.get('content-range') === `bytes 0-99/${total}`,
    `Content-Range « bytes 0-99/${total} » attendu, reçu ${rep.entetes.get('content-range')}`);
  verifier(rep.octets.length === 100 && rep.octets.equals(ctx.wav.subarray(0, 100)),
    'la plage doit contenir exactement les 100 premiers octets');
  const hors = await appel('GET', chemin, {
    jeton: ctx.jeton, entetes: { range: `bytes=${total + 100}-` },
  });
  statut(hors, 416, 'plage au-delà de la fin du fichier');
  verifier(hors.entetes.get('content-range') === `bytes */${total}`,
    `Content-Range « bytes */${total} » attendu avec 416`);
});

critere('C22', 'EF-08', 'L\'étudiant retrouve ses demandes', ['C18'], async () => {
  const rep = await appel('GET', '/api/v1/requetes', { jeton: ctx.jeton });
  statut(rep, 200, 'liste de mes demandes');
  const ids = rep.donnees.map((r) => r.id);
  verifier(ids.includes(ctx.resume.id) && ids.includes(ctx.audio.id), 'demandes manquantes');
  verifier(ids.indexOf(ctx.audio.id) < ids.indexOf(ctx.resume.id),
    'les demandes doivent aller de la plus récente à la plus ancienne');
});

critere('C23', 'ENF-06', 'Les demandes sont cloisonnées', ['C15'], async () => {
  const email = `autre-${SUFFIXE}@mozart.local`;
  await appel('POST', '/api/v1/auth/inscription', {
    json: { email, motDePasse: MOT_DE_PASSE, nom: 'Autre Étudiant' },
  });
  const session = await appel('POST', '/api/v1/auth/connexion', {
    json: { email, motDePasse: MOT_DE_PASSE },
  });
  statut(session, 200, 'connexion d\'un second étudiant');
  const jeton = session.donnees.jeton;
  const chemin = `/api/v1/requetes/${ctx.resume.id}`;
  probleme(await appel('GET', chemin, { jeton }), 404, 'demande d\'un autre étudiant');
  const usurpation = { 'x-utilisateur-id': ctx.etudiant.id, 'x-utilisateur-role': 'enseignant' };
  const rep = await appel('GET', chemin, { jeton, entetes: usurpation });
  probleme(rep, 404, 'même demande avec un en-tête x-utilisateur-id forgé');
  const liste = await appel('GET', '/api/v1/requetes', { jeton, entetes: usurpation });
  statut(liste, 200, 'liste avec un en-tête forgé');
  verifier(!liste.donnees.some((r) => r.id === ctx.resume.id),
    'la passerelle doit supprimer les en-têtes x-utilisateur-* venus du client');
});

critere('C24', 'ENF-06', 'Les routes internes sont fermées', ['C01'], async () => {
  const id = ctx.livreId ?? crypto.randomUUID();
  for (const [methode, chemin] of [
    ['GET', `/internal/livres/${id}/chapitres/1`],
    ['POST', '/internal/resultats'],
    ['GET', '/.well-known/jwks.json'],
  ]) {
    const json = methode === 'POST' ? {} : undefined;
    const rep = await appel(methode, chemin, { jeton: ctx.jetonEnseignant, json });
    statut(rep, 404, `${methode} ${chemin} par la passerelle`);
  }
});

critere('C25', 'ENF-08', 'Les erreurs et x-request-id suivent le contrat', ['C01'], async () => {
  const rep = await appel('GET', `/api/v1/livres/${crypto.randomUUID()}`);
  probleme(rep, 404, 'livre inconnu');
  verifier(rep.entetes.get('x-request-id'), 'en-tête x-request-id absent de la réponse');
  const id = `recette-${SUFFIXE}`;
  const repris = await appel('GET', '/api/v1/livres', { entetes: { 'x-request-id': id } });
  verifier(repris.entetes.get('x-request-id') === id,
    'la passerelle doit reprendre le x-request-id valide envoyé par le client');
});

critere('C26', 'ENF-01', 'Le catalogue répond vite (p95 < 300 ms)', ['C11'], async () => {
  const durees = [];
  for (let i = 0; i < 20; i += 1) {
    const rep = await appel('GET', `/api/v1/livres?q=${encodeURIComponent(ctx.titre)}`);
    statut(rep, 200, 'lecture du catalogue');
    durees.push(rep.ms);
  }
  durees.sort((a, b) => a - b);
  const p95 = durees[Math.ceil(0.95 * durees.length) - 1];
  ctx.p95 = Math.round(p95);
  verifier(p95 < 300, `p95 de ${ctx.p95} ms sur 20 lectures`);
});

// ---------------------------------------------------------------------------------------
// Exécution

console.log(`MOZART Lecture : recette de bout en bout sur ${BASE}\n`);
const etats = new Map();
for (const c of criteres) {
  const titre = `${c.id} ${c.exigence.padEnd(6)} ${c.libelle}`;
  const prealable = c.apres.find((id) => etats.get(id) !== 'ok');
  if (prealable) {
    etats.set(c.id, 'saute');
    console.log(`[SAUTÉ] ${titre} (dépend de ${prealable})`);
    continue;
  }
  const debut = performance.now();
  try {
    await c.verification();
    etats.set(c.id, 'ok');
    const duree = `${Math.round(performance.now() - debut)} ms`;
    console.log(`[OK]    ${titre} (${c.id === 'C26' ? `p95 ${ctx.p95} ms` : duree})`);
  } catch (erreur) {
    etats.set(c.id, 'echec');
    const cause = erreur.cause?.code ? ` (${erreur.cause.code})` : '';
    const aide = erreur instanceof Echec ? '' : ' : MOZART est-il lancé ?';
    console.log(`[ÉCHEC] ${titre}\n        ${erreur.message}${cause}${aide}`);
  }
}

const compte = (etat) => [...etats.values()].filter((e) => e === etat).length;
const reussis = compte('ok');
console.log(`\nBilan : ${reussis} critères satisfaits sur ${criteres.length}`
  + ` (${compte('echec')} en échec, ${compte('saute')} non exécutés).`);
process.exitCode = reussis === criteres.length ? 0 : 1;
