// Options du cookie de session, exactement comme le skill nextjs-frontend-mozart :
// httpOnly, sameSite 'lax', secure si COOKIE_SECURISE=true, maxAge = expireDans, path '/'.
// Module pur, testé.

export interface OptionsCookieSession {
  httpOnly: true;
  sameSite: "lax";
  secure: boolean;
  maxAge: number;
  path: "/";
}

/** `secure` seulement si la variable vaut exactement « true » (HTTPS en production). */
export function cookieSecurise(valeur: string | undefined): boolean {
  return valeur === "true";
}

/** `expireDans` vient de la Session validée (entier positif, en secondes). */
export function optionsCookieSession(expireDans: number, securise: boolean): OptionsCookieSession {
  return { httpOnly: true, sameSite: "lax", secure: securise, maxAge: expireDans, path: "/" };
}
