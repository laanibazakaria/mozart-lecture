// Tests des couvertures générées (lib/couverture.ts), avec le lanceur intégré de Node,
// qui retire lui-même les types du fichier TypeScript.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  COMPOSITIONS,
  TOILES,
  couvertureDe,
  empreinte,
  initiale,
  tailleTitre,
} from "../lib/couverture.ts";

describe("couvertures générées", () => {
  it("donnent toujours la même couverture au même livre", () => {
    const livre = { titre: "Le Gardien du phare", auteur: "Hélène Marceau" };
    assert.deepEqual(couvertureDe(livre), couvertureDe({ ...livre }));
  });

  it("ignorent les espaces autour du titre et de l'auteur", () => {
    assert.deepEqual(
      couvertureDe({ titre: "  Le Gardien du phare ", auteur: " Hélène Marceau" }),
      couvertureDe({ titre: "Le Gardien du phare", auteur: "Hélène Marceau" }),
    );
  });

  it("calculent la même empreinte pour un accent composé ou décomposé", () => {
    assert.equal(empreinte("H\u00e9l\u00e8ne"), empreinte("He\u0301le\u0300ne"));
    assert.notEqual(empreinte("phare"), empreinte("phares"));
  });

  it("emploient toutes les toiles et toutes les compositions", () => {
    const toiles = new Set();
    const compositions = new Set();
    for (let i = 0; i < 200; i++) {
      const c = couvertureDe({ titre: `Livre ${i}`, auteur: `Auteur ${i % 7}` });
      toiles.add(c.toile);
      compositions.add(c.composition);
    }
    assert.deepEqual([...toiles].sort(), [...TOILES].sort());
    assert.deepEqual([...compositions].sort(), [...COMPOSITIONS].sort());
  });

  it("donnent le bandeau moins souvent que les autres compositions", () => {
    const compte = { filets: 0, cadre: 0, bandeau: 0, lettrine: 0 };
    for (let i = 0; i < 11000; i++) {
      compte[couvertureDe({ titre: `Titre ${i}`, auteur: `Auteur ${i % 97}` }).composition]++;
    }
    for (const autre of ["filets", "cadre", "lettrine"]) {
      assert.ok(compte.bandeau < compte[autre] * 0.8, `bandeau ${compte.bandeau}, ${autre} ${compte[autre]}`);
    }
    // Poids 2 sur 11 : autour de 18 %.
    assert.ok(Math.abs(compte.bandeau / 11000 - 2 / 11) < 0.02);
  });

  it("donnent la sarcelle et le vélin moins souvent que les autres toiles", () => {
    const compte = { encre: 0, petrole: 0, ardoise: 0, sarcelle: 0, rouille: 0, velin: 0 };
    for (let i = 0; i < 16000; i++) {
      compte[couvertureDe({ titre: `Titre ${i}`, auteur: `Auteur ${i % 97}` }).toile]++;
    }
    for (const rare of ["sarcelle", "velin"]) {
      // Poids 2 sur 16 : autour de 12,5 %.
      assert.ok(Math.abs(compte[rare] / 16000 - 2 / 16) < 0.015, `${rare} : ${compte[rare]}`);
    }
    for (const courante of ["encre", "petrole", "ardoise", "rouille"]) {
      assert.ok(Math.abs(compte[courante] / 16000 - 3 / 16) < 0.015, `${courante} : ${compte[courante]}`);
    }
  });

  it("tirent la toile et la composition indépendamment l'une de l'autre", () => {
    // Chaque toile doit recevoir chaque composition : sans indépendance, des couples manquent.
    const couples = new Set();
    for (let i = 0; i < 4000; i++) {
      const c = couvertureDe({ titre: `Livre ${i}`, auteur: "Anonyme" });
      couples.add(`${c.toile}/${c.composition}`);
    }
    assert.equal(couples.size, 6 * 4);
  });

  it("donnent trois couvertures différentes aux trois livres de démonstration", () => {
    const demonstration = [
      { titre: "Le Gardien du phare", auteur: "Hélène Marceau" },
      { titre: "Carnets d'un herboriste", auteur: "Paul Délignon" },
      { titre: "Letters from the Harbour", auteur: "Ada Whitcombe" },
    ].map((livre) => {
      const c = couvertureDe(livre);
      return `${c.toile}/${c.composition}`;
    });
    assert.equal(new Set(demonstration).size, 3, demonstration.join(", "));
  });

  it("donnent le vélin, en ton clair, à un livre connu", () => {
    const c = couvertureDe({ titre: "Faust", auteur: "Johann Wolfgang von Goethe" });
    assert.equal(c.toile, "velin");
    assert.equal(c.ton, "clair");
  });

  it("donnent une toile sombre, en ton sombre, à un autre livre connu", () => {
    const c = couvertureDe({ titre: "Emma", auteur: "Jane Austen" });
    assert.equal(c.toile, "rouille");
    assert.equal(c.ton, "sombre");
  });

  it("choisissent la taille du titre selon sa longueur", () => {
    assert.equal(tailleTitre("Emma"), "grand");
    assert.equal(tailleTitre("Middlemarch"), "moyen"); // titre court, mais un mot long
    assert.equal(tailleTitre("Anticonstitutionnellement"), "petit");
    assert.equal(tailleTitre("Le Gardien du phare"), "moyen");
    assert.equal(
      tailleTitre("Vingt mille lieues sous les mers, tour du monde sous-marin"),
      "petit",
    );
  });

  it("prennent la lettrine après l'article initial", () => {
    assert.equal(initiale("Le Gardien du phare"), "G");
    assert.equal(initiale("L'Étranger"), "É");
    assert.equal(initiale("L’Assommoir"), "A");
    assert.equal(initiale("The Harbour"), "H");
    assert.equal(initiale("Carnets d'un herboriste"), "C");
    assert.equal(initiale("1984"), "1");
    assert.equal(initiale("Les"), "L"); // un titre qui n'est qu'un article garde sa lettre
  });
});
