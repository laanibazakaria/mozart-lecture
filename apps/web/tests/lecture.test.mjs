// Tests de la mise en page du lecteur (lib/lecture.ts).
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  adresseChapitre,
  adresseConnexion,
  aLettrine,
  LONGUEUR_MIN_LETTRINE,
  paragraphes,
  voisins,
} from "../lib/lecture.ts";

describe("reconstruction des paragraphes", () => {
  it("sépare les paragraphes par une ligne vide", () => {
    assert.deepEqual(paragraphes("Premier.\n\nSecond."), ["Premier.", "Second."]);
  });

  it("change un simple retour à la ligne en espace", () => {
    assert.deepEqual(paragraphes("Il était une\nfois un\nlivre."), ["Il était une fois un livre."]);
  });

  it("accepte une ligne « vide » faite de blancs, et plusieurs lignes vides", () => {
    assert.deepEqual(paragraphes("Un.\n   \nDeux.\n\n\n\nTrois."), ["Un.", "Deux.", "Trois."]);
    assert.deepEqual(paragraphes("Un.\n\t\nDeux."), ["Un.", "Deux."]);
  });

  it("accepte les fins de ligne Windows et Mac", () => {
    assert.deepEqual(paragraphes("A\r\nb\r\n\r\nC"), ["A b", "C"]);
    assert.deepEqual(paragraphes("A\rb\r\rC"), ["A b", "C"]);
  });

  it("réduit les blancs et retire ceux des bords, sans toucher aux insécables", () => {
    assert.deepEqual(paragraphes("  Mot   à\t\tmot  \n   suite  "), ["Mot à mot suite"]);
    assert.deepEqual(paragraphes("« Oui\u00A0»"), ["« Oui\u00A0»"]);
  });

  it("garde les tirets de dialogue en tête de paragraphe", () => {
    assert.deepEqual(paragraphes("— Viens.\n\n— Non."), ["— Viens.", "— Non."]);
  });

  it("ne rend aucun paragraphe pour un texte vide ou blanc", () => {
    assert.deepEqual(paragraphes(""), []);
    assert.deepEqual(paragraphes(" \n\n \n"), []);
  });
});

describe("lettrine", () => {
  const long = "L".padEnd(LONGUEUR_MIN_LETTRINE, "a");

  it("orne un premier paragraphe assez long qui commence par une lettre", () => {
    assert.equal(aLettrine(long), true);
    assert.equal(aLettrine("É" + long.slice(1)), true);
  });

  it("n'orne ni un dialogue, ni un guillemet, ni un chiffre, ni un paragraphe court", () => {
    assert.equal(aLettrine("— " + long), false);
    assert.equal(aLettrine("« " + long), false);
    assert.equal(aLettrine("1" + long), false);
    assert.equal(aLettrine("Court."), false);
    assert.equal(aLettrine(undefined), false);
  });
});

describe("voisins d'un chapitre", () => {
  const table = [
    { numero: 1, titre: "Un" },
    { numero: 2, titre: "Deux" },
    { numero: 5, titre: "Cinq" },
  ];

  it("donne le précédent et le suivant", () => {
    const v = voisins(table, 2);
    assert.equal(v.rang, 2);
    assert.equal(v.total, 3);
    assert.equal(v.precedent.titre, "Un");
    assert.equal(v.suivant.titre, "Cinq");
  });

  it("n'a pas de précédent au premier, ni de suivant au dernier", () => {
    assert.equal(voisins(table, 1).precedent, null);
    assert.equal(voisins(table, 5).suivant, null);
    assert.equal(voisins(table, 5).rang, 3);
  });

  it("rend null pour un numéro absent de la table", () => {
    assert.equal(voisins(table, 3), null);
    assert.equal(voisins(table, 9), null);
    assert.equal(voisins([], 1), null);
  });
});

describe("adresses", () => {
  it("construit l'adresse d'un chapitre", () => {
    assert.equal(adresseChapitre("abc", 4), "/livres/abc/lire/4");
  });

  it("encode l'adresse de retour de la connexion", () => {
    assert.equal(
      adresseConnexion("/livres/abc/lire/4"),
      "/connexion?suivant=%2Flivres%2Fabc%2Flire%2F4",
    );
  });
});
