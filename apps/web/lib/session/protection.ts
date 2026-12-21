// Pages réservées aux utilisateurs connectés, et décision de proxy.ts. Module pur, testé.
// Le contrôle est optimiste : seule la présence du cookie compte ; la passerelle reste
// seule juge du jeton et des droits (un cookie expiré passe, la page reçoit alors 401).
import { adresseConnexion } from "./suivant.ts";

/** Nom du cookie de session ; son contenu, le jeton, ne quitte jamais le serveur. */
export const NOM_COOKIE_SESSION = "mozart_session";

// Mêmes motifs que le `matcher` de proxy.ts (qui doit rester une constante littérale) :
// /livres/*/lire/*, /demandes et /enseignant/*.
const PROTEGEES = [
  /^\/livres\/[^/]+\/lire\/[^/]+\/?$/,
  /^\/demandes(?:\/.*)?$/,
  /^\/enseignant(?:\/.*)?$/,
];

export function estPageProtegee(chemin: string): boolean {
  return PROTEGEES.some((motif) => motif.test(chemin));
}

/**
 * Adresse de connexion vers laquelle renvoyer, ou null pour laisser passer.
 * `chemin` et `recherche` sont ceux de la requête d'origine (recherche avec son « ? »).
 */
export function redirectionProtegee(
  chemin: string,
  recherche: string,
  aCookie: boolean,
): string | null {
  if (aCookie || !estPageProtegee(chemin)) return null;
  return adresseConnexion(`${chemin}${recherche}`);
}
