// Tests des langues des livres (lib/langues.ts).
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  LANGUES_PROPOSEES,
  estCodeLangue,
  languesDuFiltre,
  libelleLangue,
  nomLangue,
} from "../lib/langues.ts";

describe("langues des livres", () => {
  it("propose le français et l'anglais", () => {
    assert.deepEqual([...LANGUES_PROPOSEES], ["fr", "en"]);
  });

  it("reconnaît les codes ISO 639-1 en minuscules", () => {
    for (const code of ["fr", "en", "de", "ar"]) assert.ok(estCodeLangue(code), code);
    for (const code of ["FR", "fra", "f", "f1", "", null, undefined]) {
      assert.equal(estCodeLangue(code), false, String(code));
    }
  });

  it("nomme les langues en français", () => {
    assert.equal(nomLangue("fr"), "français");
    assert.equal(nomLangue("en"), "anglais");
    assert.equal(nomLangue("de"), "allemand");
    assert.equal(libelleLangue("fr"), "Français");
    assert.equal(libelleLangue("ar"), "Arabe");
  });

  it("montre le code en capitales pour une langue inconnue", () => {
    assert.equal(nomLangue("zz"), "ZZ");
    assert.equal(libelleLangue("zz"), "ZZ");
    assert.equal(nomLangue("xyz"), "XYZ");
  });

  it("ajoute au filtre une langue demandée hors de la liste", () => {
    assert.deepEqual(languesDuFiltre(null), ["fr", "en"]);
    assert.deepEqual(languesDuFiltre("en"), ["fr", "en"]);
    assert.deepEqual(languesDuFiltre("de"), ["fr", "en", "de"]);
    assert.deepEqual(languesDuFiltre("DE"), ["fr", "en"]);
  });
});
