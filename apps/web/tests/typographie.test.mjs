// Tests de la typographie française de l'interface (lib/typographie.ts).
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { apostrophes, composerSelonLangue, guillemetsAnglais, typographier } from "../lib/typographie.ts";

// Les caractères attendus sont écrits ici en clair, sans les reprendre du module testé.
const F = "\u202F"; // espace fine insécable
const I = "\u00A0"; // espace insécable
const A = "\u2019"; // apostrophe typographique
const O = "\u201C"; // “
const C = "\u201D"; // ”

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

describe("guillemets anglais (F6)", () => {
  it("tourne les guillemets droits selon leur place", () => {
    assert.equal(guillemetsAnglais('"Ahoy," she said.'), `${O}Ahoy,${C} she said.`);
    assert.equal(guillemetsAnglais('He wrote "home" twice.'), `He wrote ${O}home${C} twice.`);
    assert.equal(guillemetsAnglais('("quiet")'), `(${O}quiet${C})`);
    assert.equal(guillemetsAnglais('—"Who?"'), `—${O}Who?${C}`);
    assert.equal(guillemetsAnglais('"Go."\n"Now."'), `${O}Go.${C}\n${O}Now.${C}`);
  });
  it("laisse droit un guillemet ambigu", () => {
    assert.equal(guillemetsAnglais('a " b'), 'a " b');
    assert.equal(guillemetsAnglais('5\'11"tall'), '5\'11"tall');
  });
  it("ne s'applique qu'à l'anglais", () => {
    assert.equal(composerSelonLangue('Tom\'s "boat"', "en"), `Tom${A}s ${O}boat${C}`);
    assert.equal(composerSelonLangue('Das "Boot"', "de"), 'Das "Boot"');
  });
});
