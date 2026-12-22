// Deux décisions, avant toute page (pures et testées) :
// - protection des pages réservées : sans cookie de session, renvoi vers /connexion, avec
//   `suivant` = chemin et requête d'origine. Contrôle optimiste : seule la présence du
//   cookie compte ; la passerelle reste seule juge du jeton et des droits ;
// - forme canonique de l'adresse du catalogue (F6) : jugée ici pour garder un vrai 307, la
//   page étant enveloppée par son loading.tsx. Next.js retire de `nextUrl` ses paramètres
//   internes (`_rsc`), qui ne faussent donc pas la comparaison.
import { NextResponse, type NextRequest } from "next/server";
import { redirectionCatalogue } from "./lib/catalogue/parametres.ts";
import { NOM_COOKIE_SESSION, redirectionProtegee } from "./lib/session/protection.ts";

export function proxy(requete: NextRequest) {
  const { pathname, search, searchParams } = requete.nextUrl;
  const cible =
    redirectionCatalogue(pathname, searchParams) ??
    redirectionProtegee(pathname, search, requete.cookies.has(NOM_COOKIE_SESSION));
  if (cible === null) return NextResponse.next();
  return NextResponse.redirect(new URL(cible, requete.url));
}

// Constante littérale (analysée au build). Mêmes pages que lib/session/protection.ts :
// /livres/*/lire/*, /demandes et /enseignant/* ; et « / », pour le catalogue.
export const config = {
  // « :chemin* » accepte zéro segment : /demandes et /enseignant eux-mêmes sont couverts.
  matcher: ["/", "/livres/:id/lire/:numero", "/demandes/:chemin*", "/enseignant/:chemin*"],
};
