// Tests de la typographie française de l'interface (lib/typographie.ts).
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { apostrophes, composerSelonLangue, typographier } from "../lib/typographie.ts";

// Les caractères attendus sont écrits ici en clair, sans les reprendre du module testé.
const F = "\u202F"; // espace fine insécable
const I = "\u00A0"; // espace insécable
const A = "\u2019"; // apostrophe typographique

describe("typographie française", () => {
  it("remplace l'apostrophe droite par l'apostrophe typographique", () => {
    assert.equal(typographier("Carnets d'un herboriste"), `Carnets d${A}un herboriste`);
    assert.equal(typographier("L'Étranger : l'enfance"), `L${A}Étranger${F}: l${A}enfance`);
    assert.equal(apostrophes("Stevenson's Fables"), `Stevenson${A}s Fables`);
    // L'anglais garde ses espaces : seule l'apostrophe change.
    assert.equal(apostrophes("Why not?"), "Why not?");
  });

  it("met une espace fine insécable avant ; : ! ?", () => {
    assert.equal(typographier("Vraiment ?"), `Vraiment${F}?`);
    assert.equal(typographier("Vraiment?"), `Vraiment${F}?`);
    assert.equal(typographier("Attention : lisez ; puis !"), `Attention${F}: lisez${F}; puis${F}!`);
  });

  it("met une seule espace fine avant les groupes ?! et !?", () => {
    assert.equal(typographier("Vraiment?!"), `Vraiment${F}?!`);
    assert.equal(typographier("Vraiment ?!"), `Vraiment${F}?!`);
    assert.equal(typographier("Vraiment!?"), `Vraiment${F}!?`);
    assert.equal(typographier("Vraiment !? Oui."), `Vraiment${F}!? Oui.`);
    assert.equal(typographier(`Vraiment${F}?!`), `Vraiment${F}?!`);
  });

  it("met des espaces insécables à l'intérieur des guillemets", () => {
    assert.equal(typographier("pour « phare »"), `pour «${I}phare${I}»`);
    assert.equal(typographier("pour «phare»"), `pour «${I}phare${I}»`);
  });

  it("traite une ponctuation qui suit un guillemet fermant", () => {
    assert.equal(typographier("Aucun livre pour « phare » ?"), `Aucun livre pour «${I}phare${I}»${F}?`);
  });

  it("ne touche ni aux heures, ni aux adresses, ni à un texte déjà composé", () => {
    assert.equal(typographier("à 10:30"), "à 10:30");
    assert.equal(typographier("http://localhost:8080"), "http://localhost:8080");
    const compose = `Vraiment${F}? «${I}oui${I}»`;
    assert.equal(typographier(compose), compose);
  });

  it("compose selon la langue du livre", () => {
    assert.equal(composerSelonLangue("L'Île : récit", "fr"), `L${A}Île${F}: récit`);
    assert.equal(composerSelonLangue("Who's there?", "en"), `Who${A}s there?`);
    assert.equal(composerSelonLangue("Was ist das?", "de"), "Was ist das?");
  });
});
