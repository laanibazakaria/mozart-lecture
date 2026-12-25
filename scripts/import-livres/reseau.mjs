// Téléchargements polis : un agent qui dit qui il est, des pauses entre deux requêtes, et
// une nouvelle tentative, après le délai demandé, quand le site est occupé (429, 5xx).

export const AGENT = 'MOZART-Lecture-import/0.1 (projet etudiant ; Node.js)';

export const pause = (ms) => new Promise((resoudre) => setTimeout(resoudre, ms));

/**
 * Une requête GET ; renvoie le texte, le JSON avec { json: true }, ou un Buffer avec
 * { octets: true }. delai : secondes avant d'abandonner une tentative.
 */
export async function telecharger(url, { json = false, octets = false, essais = 3, delai = 60 } = {}) {
  for (let essai = 1; ; essai += 1) {
    let reponse;
    try {
      reponse = await fetch(url, {
        headers: { 'user-agent': AGENT, accept: json ? 'application/json' : '*/*' },
        signal: AbortSignal.timeout(delai * 1000),
      });
    } catch (erreur) {
      if (essai >= essais) throw new Error(`${url} : ${erreur.cause?.code ?? erreur.message}`);
      await pause(3000 * essai);
      continue;
    }
    if ((reponse.status === 429 || reponse.status >= 500) && essai < essais) {
      const attente = Number(reponse.headers.get('retry-after'));
      await pause((Number.isFinite(attente) && attente > 0 ? Math.min(attente, 120) : 5 * essai) * 1000);
      continue;
    }
    if (!reponse.ok) throw new Error(`${url} : statut ${reponse.status}`);
    if (octets) return Buffer.from(await reponse.arrayBuffer());
    return json ? reponse.json() : reponse.text();
  }
}
