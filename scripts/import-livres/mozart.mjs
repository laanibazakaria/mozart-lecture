// Client de l'API publique de MOZART (docs/contrats/api.md), par la passerelle : connexion
// de l'enseignant, recherche d'un doublon, création de la fiche, import du texte.

import { randomUUID } from 'node:crypto';
import { pause } from './reseau.mjs';

export class ErreurMozart extends Error {}

export function client(base) {
  const racine = base.replace(/\/+$/, '');
  let jeton = null;

  async function appel(methode, chemin, { json, formulaire } = {}) {
    const entetes = { 'x-request-id': `import-${randomUUID()}` };
    if (jeton) entetes.authorization = `Bearer ${jeton}`;
    let body = formulaire;
    if (json !== undefined) {
      entetes['content-type'] = 'application/json';
      body = JSON.stringify(json);
    }
    let reponse;
    try {
      reponse = await fetch(racine + chemin, {
        method: methode, headers: entetes, body, signal: AbortSignal.timeout(60_000),
      });
    } catch (erreur) {
      throw new ErreurMozart(`MOZART injoignable (${racine}) : ${erreur.cause?.code ?? erreur.message}`);
    }
    const texte = await reponse.text();
    let donnees = null;
    try {
      donnees = texte ? JSON.parse(texte) : null;
    } catch {
      donnees = null;
    }
    if (!reponse.ok) {
      // Problem Details (RFC 9457) : « detail » explique l'erreur.
      const detail = donnees?.detail ?? donnees?.title ?? texte.slice(0, 200);
      throw new ErreurMozart(`${methode} ${chemin} : ${reponse.status} ${detail}`);
    }
    return donnees;
  }

  return {
    async connecter(email, motDePasse) {
      const session = await appel('POST', '/api/v1/auth/connexion', { json: { email, motDePasse } });
      if (session.utilisateur?.role !== 'enseignant') {
        throw new ErreurMozart(`le compte ${email} n'est pas enseignant : il ne peut pas créer de livre`);
      }
      jeton = session.jeton;
      return session.utilisateur;
    },

    /** Un livre disponible de même titre et de même auteur, ou null. */
    async doublon({ titre, auteur }) {
      const q = encodeURIComponent(titre.slice(0, 100));
      const page = await appel('GET', `/api/v1/livres?q=${q}&taille=100`);
      const pareil = (a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' }) === 0;
      return page.elements.find((l) => pareil(l.titre, titre) && pareil(l.auteur, auteur)) ?? null;
    },

    async creerLivre({ titre, auteur, annee, langue, resume }) {
      const fiche = { titre, auteur, langue };
      if (Number.isInteger(annee)) fiche.annee = annee;
      if (resume) fiche.resume = resume;
      return appel('POST', '/api/v1/livres', { json: fiche });
    },

    async importerTexte(livreId, fichier, nomFichier) {
      const formulaire = new FormData();
      formulaire.set('fichier', new Blob([fichier], { type: 'text/plain; charset=utf-8' }), nomFichier);
      return appel('PUT', `/api/v1/livres/${livreId}/contenu`, { formulaire });
    },

    /** Attend que le livre devienne « disponible » ; renvoie son statut final. */
    async attendreDisponible(livreId, secondes = 20) {
      const limite = Date.now() + secondes * 1000;
      let livre;
      do {
        livre = await appel('GET', `/api/v1/livres/${livreId}`);
        if (livre.statut === 'disponible') break;
        await pause(500);
      } while (Date.now() < limite);
      return livre.statut;
    },
  };
}
