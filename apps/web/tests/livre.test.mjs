// Tests des calculs d'affichage de la fiche et du lecteur (lib/livre.ts).
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  dureeCourte,
  dureeLecture,
  formaterMots,
  lireNumero,
  minutesDeLecture,
  MOTS_PAR_MINUTE,
} from "../lib/livre.ts";

const NBSP = "\u00A0";
const FINE = "\u202F";

describe("durée de lecture", () => {
  it("repose sur l'hypothèse de 200 mots par minute", () => {
    assert.equal(MOTS_PAR_MINUTE, 200);
  });

  it("arrondit à la minute supérieure", () => {
    assert.equal(minutesDeLecture(200), 1);
    assert.equal(minutesDeLecture(201), 2);
    assert.equal(minutesDeLecture(1830), 10);
    assert.equal(minutesDeLecture(0), 0);
    assert.equal(minutesDeLecture(-5), 0);
  });

  it("dit « moins d’une minute » sous 200 mots, rien pour un texte vide", () => {
    assert.equal(dureeLecture(1), "moins d’une minute");
    assert.equal(dureeLecture(199), "moins d’une minute");
    assert.equal(dureeLecture(0), null);
    assert.equal(dureeLecture(Number.NaN), null);
  });

  it("écrit les minutes, puis les heures", () => {
    assert.equal(dureeLecture(200), `1${NBSP}min`);
    assert.equal(dureeLecture(11_800), `59${NBSP}min`);
    assert.equal(dureeLecture(12_000), `1${NBSP}h`);
    assert.equal(dureeLecture(25_000), `2${NBSP}h${NBSP}05`);
  });

  it("a une forme courte, d'une minute au moins, pour la table des matières", () => {
    assert.equal(dureeCourte(1), `1${NBSP}min`);
    assert.equal(dureeCourte(450), `3${NBSP}min`);
    assert.equal(dureeCourte(25_000), `2${NBSP}h${NBSP}05`);
    assert.equal(dureeCourte(0), null);
  });
});

describe("nombres", () => {
  it("accorde « mot » et sépare les milliers par une espace fine", () => {
    assert.equal(formaterMots(1), `1${NBSP}mot`);
    assert.equal(formaterMots(182), `182${NBSP}mots`);
    assert.equal(formaterMots(1830), `1${FINE}830${NBSP}mots`);
  });
});

describe("numéro de chapitre dans l'adresse", () => {
  it("accepte un entier positif écrit simplement", () => {
    assert.equal(lireNumero("1"), 1);
    assert.equal(lireNumero("12"), 12);
    assert.equal(lireNumero("999999"), 999_999);
  });

  it("refuse tout le reste", () => {
    for (const texte of ["", "abc", "0", "-1", "01", "1.5", "1e3", " 1", "1 ", "+1", "1000000", "%31"]) {
      assert.equal(lireNumero(texte), null, texte);
    }
  });
});
