// Protection des pages réservées : sans cookie de session, renvoi vers /connexion, avec
// `suivant` = chemin et requête d'origine. Contrôle optimiste : seule la présence du cookie
// compte ; la passerelle reste seule juge du jeton et des droits.
import { NextResponse, type NextRequest } from "next/server";
import { NOM_COOKIE_SESSION, redirectionProtegee } from "./lib/session/protection.ts";

export function proxy(requete: NextRequest) {
  const { pathname, search } = requete.nextUrl;
  const cible = redirectionProtegee(pathname, search, requete.cookies.has(NOM_COOKIE_SESSION));
  if (cible === null) return NextResponse.next();
  return NextResponse.redirect(new URL(cible, requete.url));
}

// Constante littérale (analysée au build). Mêmes pages que lib/session/protection.ts :
// /livres/*/lire/*, /demandes et /enseignant/*.
export const config = {
  // « :chemin* » accepte zéro segment : /demandes et /enseignant eux-mêmes sont couverts.
  matcher: ["/livres/:id/lire/:numero", "/demandes/:chemin*", "/enseignant/:chemin*"],
};
