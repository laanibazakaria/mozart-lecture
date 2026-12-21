// Tests de la session : options du cookie, validation des formulaires, erreurs affichées.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cookieSecurise, optionsCookieSession } from "../lib/session/cookie.ts";
import {
  ERREUR_CHAMPS_REFUSES,
  ERREUR_IDENTIFIANTS,
  erreurApresInscription,
  erreurDeConnexion,
  erreurDInscription,
  estAdresseValide,
  lireChamp,
  MESSAGES,
  validerConnexion,
  validerInscription,
} from "../lib/session/formulaires.ts";

const formulaire = (champs) => {
  const donnees = new FormData();
  for (const [nom, valeur] of Object.entries(champs)) donnees.append(nom, valeur);
  return donnees;
};
const erreurApi = (genre) => ({ genre, messageUtilisateur: `message ${genre}`, requestId: "ref-42" });

describe("cookie de session", () => {
  it("a exactement les options du skill", () => {
    assert.deepEqual(optionsCookieSession(3600, false), {
      httpOnly: true, sameSite: "lax", secure: false, maxAge: 3600, path: "/",
    });
    assert.equal(optionsCookieSession(1800, true).secure, true);
    assert.equal(optionsCookieSession(1800, true).maxAge, 1800);
  });

  it("n'est sécurisé que si COOKIE_SECURISE vaut exactement « true »", () => {
    assert.equal(cookieSecurise("true"), true);
    for (const valeur of [undefined, "", "false", "TRUE", "1", "oui"]) {
      assert.equal(cookieSecurise(valeur), false, String(valeur));
    }
  });
});

describe("validation de la connexion", () => {
  it("accepte une adresse et un mot de passe, sans règle de longueur", () => {
    const { valeurs, erreurs } = validerConnexion(formulaire({ email: "  a@exemple.fr ", motDePasse: "court" }));
    assert.deepEqual(erreurs, {});
    assert.equal(valeurs.email, "a@exemple.fr");
    assert.equal(valeurs.motDePasse, "court");
  });

  it("signale les champs vides et une adresse invalide", () => {
    assert.deepEqual(validerConnexion(formulaire({})).erreurs, {
      email: MESSAGES.emailVide, motDePasse: MESSAGES.motDePasseVide,
    });
    assert.equal(validerConnexion(formulaire({ email: "pas-une-adresse", motDePasse: "x" })).erreurs.email, MESSAGES.emailInvalide);
  });

  it("ne rogne jamais le mot de passe", () => {
    assert.equal(validerConnexion(formulaire({ email: "a@b.fr", motDePasse: "  espaces  " })).valeurs.motDePasse, "  espaces  ");
  });
});

describe("validation de l'inscription (contrat et PRD seulement)", () => {
  it("accepte un nom, une adresse et 8 caractères", () => {
    const { erreurs, valeurs } = validerInscription(formulaire({ nom: " Ada ", email: "ada@exemple.fr", motDePasse: "12345678" }));
    assert.deepEqual(erreurs, {});
    assert.equal(valeurs.nom, "Ada");
  });

  it("refuse un mot de passe de 7 caractères, un nom vide ou blanc, une adresse invalide", () => {
    const { erreurs } = validerInscription(formulaire({ nom: "   ", email: "ada@", motDePasse: "1234567" }));
    assert.deepEqual(erreurs, {
      nom: MESSAGES.nomVide, email: MESSAGES.emailInvalide, motDePasse: MESSAGES.motDePasseCourt,
    });
  });

  it("n'impose aucune longueur maximale : la passerelle en juge", () => {
    const { erreurs } = validerInscription(formulaire({
      nom: "N".repeat(500), email: "ada@exemple.fr", motDePasse: "m".repeat(500),
    }));
    assert.deepEqual(erreurs, {});
  });

  it("lit un fichier ou un champ absent comme une chaîne vide", () => {
    const donnees = formulaire({});
    donnees.append("nom", new Blob(["x"]), "x.txt");
    assert.equal(lireChamp(donnees, "nom"), "");
    assert.equal(lireChamp(donnees, "absent"), "");
  });

  it("suit la règle de type=email", () => {
    for (const adresse of ["a@b", "a.b+c@exemple.fr", "x@sous.domaine.fr"]) assert.equal(estAdresseValide(adresse), true, adresse);
    for (const adresse of ["a", "a@", "@b.fr", "a b@c.fr", "a@b..fr"]) assert.equal(estAdresseValide(adresse), false, adresse);
  });
});

describe("erreurs affichées", () => {
  it("401 à la connexion : un seul message, aucun champ désigné", () => {
    assert.deepEqual(erreurDeConnexion(erreurApi("non-connecte")), { erreurs: {}, erreur: ERREUR_IDENTIFIANTS });
    assert.equal(ERREUR_IDENTIFIANTS.reference, null);
    assert.match(ERREUR_IDENTIFIANTS.titre, /adresse ou le mot de passe/);
  });

  it("400 : « Certains champs n’ont pas été acceptés », sans référence", () => {
    assert.deepEqual(erreurDeConnexion(erreurApi("requete-invalide")).erreur, ERREUR_CHAMPS_REFUSES);
    assert.deepEqual(erreurDInscription(erreurApi("requete-invalide")).erreur, ERREUR_CHAMPS_REFUSES);
  });

  it("409 à l'inscription : sous l'adresse", () => {
    assert.deepEqual(erreurDInscription(erreurApi("conflit")), { erreurs: { email: MESSAGES.emailPris }, erreur: null });
  });

  it("panne : le message de l'erreur et sa référence", () => {
    for (const genre of ["passerelle", "delai", "injoignable", "trop-de-requetes", "reponse-invalide"]) {
      const { erreur } = erreurDeConnexion(erreurApi(genre));
      assert.equal(erreur.message, `message ${genre}`);
      assert.equal(erreur.reference, "ref-42");
      assert.equal(erreurDInscription(erreurApi(genre)).erreur.reference, "ref-42");
    }
  });

  it("compte créé mais connexion impossible : on le dit, avec la référence d'une panne", () => {
    assert.match(erreurApresInscription(erreurApi("injoignable")).titre, /compte est créé/);
    assert.equal(erreurApresInscription(erreurApi("injoignable")).reference, "ref-42");
    assert.equal(erreurApresInscription(erreurApi("non-connecte")).reference, null);
  });
});
