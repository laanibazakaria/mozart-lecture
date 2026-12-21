// Tests de `suivant` (protection contre la redirection ouverte) et de la décision de proxy.ts.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  adresseConnexion,
  adresseInscription,
  cheminSuivant,
  LONGUEUR_MAX_SUIVANT,
  meneALaLecture,
} from "../lib/session/suivant.ts";
import { estPageProtegee, NOM_COOKIE_SESSION, redirectionProtegee } from "../lib/session/protection.ts";

describe("cheminSuivant : chemins internes acceptés", () => {
  for (const chemin of [
    "/",
    "/livres/0b6f2c1e-6d3a-4c1f-9a51-2f4a0e3c9b10/lire/3",
    "/?q=victor%20hugo&langue=fr&page=2",
    "/demandes",
    "/enseignant/livres#import",
    "/%2F%2Fexemple.com", // reste un chemin du site, encodé
  ]) {
    it(`garde ${chemin}`, () => assert.equal(cheminSuivant(chemin), chemin));
  }

  it("normalise les segments « . » et « .. » sans sortir du site", () => {
    assert.equal(cheminSuivant("/livres/./x/../y"), "/livres/y");
    assert.equal(cheminSuivant("/../../demandes"), "/demandes");
  });
});

describe("cheminSuivant : tout le reste mène à l'accueil", () => {
  const pieges = {
    "deux barres": "//exemple.com",
    "deux barres et chemin": "//exemple.com/livres",
    "adresse absolue https": "https://exemple.com",
    "adresse absolue http": "http://exemple.com/",
    "protocole javascript": "javascript:alert(1)",
    "protocole data": "data:text/html,<p>x</p>",
    "sans barre initiale": "exemple.com",
    "chemin relatif": "livres/1",
    "barre inverse seule": "/\\exemple.com",
    "barre inverse en tête": "\\/exemple.com",
    "barres inverses": "\\\\exemple.com",
    "tabulation entre les barres": "/\t/exemple.com",
    "retour à la ligne entre les barres": "/\n/exemple.com",
    "retour chariot": "/\r/exemple.com",
    "caractère nul": "/\u0000/exemple.com",
    "espace en tête": " /livres",
    "séparateur de ligne Unicode": "/\u2028/exemple.com",
    "vide": "",
    "page de connexion": "/connexion",
    "page de connexion avec suivant": "/connexion?suivant=/demandes",
    "page d'inscription": "/inscription",
    "trop long": `/${"a".repeat(LONGUEUR_MAX_SUIVANT)}`,
  };
  for (const [nom, valeur] of Object.entries(pieges)) {
    it(nom, () => assert.equal(cheminSuivant(valeur), "/"));
  }

  it("refuse ce qui n'est pas une chaîne (absent, répété)", () => {
    assert.equal(cheminSuivant(undefined), "/");
    assert.equal(cheminSuivant(null), "/");
    assert.equal(cheminSuivant(["/demandes", "/livres"]), "/");
    assert.equal(cheminSuivant(42), "/");
  });

  it("accepte la longueur maximale exacte", () => {
    const chemin = `/${"a".repeat(LONGUEUR_MAX_SUIVANT - 1)}`;
    assert.equal(cheminSuivant(chemin), chemin);
  });
});

describe("adresses des pages de session", () => {
  it("encode `suivant` dans l'adresse de connexion", () => {
    assert.equal(
      adresseConnexion("/livres/abc/lire/4"),
      "/connexion?suivant=%2Flivres%2Fabc%2Flire%2F4",
    );
  });

  it("garde `suivant` vers l'inscription, requête comprise", () => {
    assert.equal(adresseInscription("/?q=hugo"), "/inscription?suivant=%2F%3Fq%3Dhugo");
  });

  it("omet `suivant` quand il mène à l'accueil ou n'est pas sûr", () => {
    assert.equal(adresseConnexion("/"), "/connexion");
    assert.equal(adresseConnexion("//exemple.com"), "/connexion");
    assert.equal(adresseInscription("https://exemple.com"), "/inscription");
  });

  it("reconnaît une page de lecture", () => {
    assert.equal(meneALaLecture("/livres/abc/lire/2"), true);
    assert.equal(meneALaLecture("/livres/abc"), false);
    assert.equal(meneALaLecture("/"), false);
  });
});

describe("pages protégées (proxy.ts)", () => {
  it("nomme le cookie comme le skill", () => assert.equal(NOM_COOKIE_SESSION, "mozart_session"));

  for (const chemin of ["/livres/abc/lire/1", "/livres/abc/lire/1/", "/demandes", "/demandes/x", "/enseignant", "/enseignant/livres", "/enseignant/livres/abc"]) {
    it(`protège ${chemin}`, () => assert.equal(estPageProtegee(chemin), true));
  }
  for (const chemin of ["/", "/livres/abc", "/livres/abc/lire", "/connexion", "/inscription", "/demandesx", "/enseignants"]) {
    it(`laisse ouverte ${chemin}`, () => assert.equal(estPageProtegee(chemin), false));
  }

  it("renvoie vers la connexion sans cookie, avec le chemin et la requête d'origine", () => {
    assert.equal(
      redirectionProtegee("/livres/abc/lire/2", "?depuis=fiche", false),
      "/connexion?suivant=%2Flivres%2Fabc%2Flire%2F2%3Fdepuis%3Dfiche",
    );
    assert.equal(redirectionProtegee("/demandes", "", false), "/connexion?suivant=%2Fdemandes");
  });

  it("laisse passer avec un cookie, et toujours sur une page publique", () => {
    assert.equal(redirectionProtegee("/demandes", "", true), null);
    assert.equal(redirectionProtegee("/livres/abc", "", false), null);
  });
});
