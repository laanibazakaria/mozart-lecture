#!/usr/bin/env node
// Petite charge pour les expériences de la partie 7 : un étudiant d'essai soumet N demandes
// de résumé sur un livre disponible, puis le script mesure le temps qu'il faut pour toutes
// les terminer. Comparez avec 1, 3 puis 8 instances de traitement.
//
// Usage, depuis la racine du dépôt :   node scripts/charge.mjs [nombre de demandes, 30 par défaut]
// Variable : MOZART_URL (défaut http://localhost:8080).

const BASE = (process.env.MOZART_URL ?? 'http://localhost:8080').replace(/\/+$/, '');
const N = Number(process.argv[2] ?? 30);
const suffixe = Date.now().toString(36);

async function appel(methode, chemin, { jeton, json } = {}) {
  const entetes = { 'content-type': 'application/json' };
  if (jeton) entetes.authorization = `Bearer ${jeton}`;
  const rep = await fetch(BASE + chemin, {
    method: methode, headers: entetes, body: json && JSON.stringify(json),
    signal: AbortSignal.timeout(15_000),
  });
  if (!rep.ok) throw new Error(`${methode} ${chemin} : statut ${rep.status}`);
  return rep.json();
}

const compte = { email: `charge-${suffixe}@mozart.local`, motDePasse: 'Charge-mozart-26' };
await appel('POST', '/api/v1/auth/inscription', { json: { ...compte, nom: 'Charge' } });
const { jeton } = await appel('POST', '/api/v1/auth/connexion', { json: compte });
const { elements } = await appel('GET', '/api/v1/livres?taille=1');
if (elements.length === 0) throw new Error('aucun livre disponible : importez-en un d\'abord');
const livre = elements[0];
console.log(`${N} demandes de résumé sur « ${livre.titre} » (${livre.nbChapitres} chapitres)`);

const debut = Date.now();
const ids = [];
for (let i = 0; i < N; i += 1) {
  const chapitre = 1 + (i % livre.nbChapitres);
  const demande = await appel('POST', '/api/v1/requetes', {
    jeton, json: { livreId: livre.id, chapitre, type: 'RESUME' },
  });
  ids.push(demande.id);
}
console.log(`Demandes acceptées en ${Date.now() - debut} ms ; attente des résultats…`);

const finis = new Map();
while (finis.size < N && Date.now() - debut < 600_000) {
  await new Promise((resoudre) => setTimeout(resoudre, 1000));
  for (const id of ids.filter((x) => !finis.has(x))) {
    const r = await appel('GET', `/api/v1/requetes/${id}`, { jeton });
    if (r.statut === 'termine' || r.statut === 'echec') finis.set(id, r.statut);
  }
  const secondes = Math.round((Date.now() - debut) / 1000);
  process.stdout.write(`\r${finis.size}/${N} terminées après ${secondes} s`);
}
const echecs = [...finis.values()].filter((s) => s === 'echec').length;
const duree = ((Date.now() - debut) / 1000).toFixed(1);
console.log(`\nToutes traitées en ${duree} s, dont ${echecs} en échec.`);
