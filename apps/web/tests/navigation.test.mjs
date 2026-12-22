// Tests de la décision de l'en-tête (lib/navigation.ts, F6) : liens courants, section du
// menu, entrées selon le rôle. Le rendu, lui, est vérifié dans le navigateur.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  SECTION_CATALOGUE,
  SECTION_CONNEXION,
  courantLien,
  dansChemin,
  entreesMenu,
  sectionMenu,
} from "../lib/navigation.ts";

describe("en-tête", () => {
  it("reconnaît une page sous un préfixe, pas un faux voisin", () => {
    assert.equal(dansChemin("/livres/abc", "/livres"), true);
    assert.equal(dansChemin("/livres", "/livres"), true);
    assert.equal(dansChemin("/livresque", "/livres"), false);
  });

  it("« Catalogue » : la page sur l'accueil, la section sur une fiche ou un chapitre", () => {
    assert.equal(courantLien("/", "/", SECTION_CATALOGUE), "page");
    assert.equal(courantLien("/livres/x", "/", SECTION_CATALOGUE), "true");
    assert.equal(courantLien("/livres/x/lire/2", "/", SECTION_CATALOGUE), "true");
    assert.equal(courantLien("/demandes", "/", SECTION_CATALOGUE), undefined);
  });

  it("« Connexion » (visiteur) : la page, et la section sur l'inscription", () => {
    assert.equal(courantLien("/connexion", "/connexion", SECTION_CONNEXION), "page");
    assert.equal(courantLien("/inscription", "/connexion", SECTION_CONNEXION), "true");
    assert.equal(courantLien("/", "/connexion", SECTION_CONNEXION), undefined);
  });

  it("menu (connecté) : section sur /demandes, et sur l'espace enseignant pour un enseignant", () => {
    assert.equal(sectionMenu("/demandes", "etudiant"), true);
    assert.equal(sectionMenu("/enseignant/livres", "enseignant"), true);
    assert.equal(sectionMenu("/enseignant/livres", "etudiant"), false);
    assert.equal(sectionMenu("/", "enseignant"), false);
  });

  it("menu : l'espace enseignant n'est offert qu'aux enseignants", () => {
    assert.deepEqual(entreesMenu("etudiant").map((e) => e.libelle), ["Mes demandes"]);
    assert.deepEqual(entreesMenu("enseignant").map((e) => e.libelle), ["Mes demandes", "Espace enseignant"]);
  });
});
