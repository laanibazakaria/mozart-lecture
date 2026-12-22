// Tests des paramètres d'URL et de la pagination du catalogue (lib/catalogue).
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  LONGUEUR_MAX_RECHERCHE,
  chaineCanonique,
  lireCriteres,
  parametresDe,
  redirectionCanonique,
  redirectionCatalogue,
  titreCatalogue,
  urlCatalogue,
} from "../lib/catalogue/parametres.ts";
import {
  TAILLE_PAGE,
  nombrePages,
  pagesAffichees,
} from "../lib/catalogue/pagination.ts";

describe("paramètres du catalogue", () => {
  it("lit des critères valides", () => {
    assert.deepEqual(lireCriteres({ q: "phare", langue: "fr", page: "2" }), {
      q: "phare",
      langue: "fr",
      page: 2,
    });
    assert.deepEqual(lireCriteres({}), { q: null, langue: null, page: 1 });
  });

  it("nettoie la recherche : espaces, NFC, longueur", () => {
    assert.equal(lireCriteres({ q: "  le   gardien \t du phare " }).q, "le gardien du phare");
    assert.equal(lireCriteres({ q: "   " }).q, null);
    assert.equal(lireCriteres({ q: "Ele\u0301na" }).q, "Eléna");
    const longue = lireCriteres({ q: "é".repeat(150) }).q;
    assert.equal([...longue].length, LONGUEUR_MAX_RECHERCHE);
  });

  it("accepte tout code de langue valide, en minuscules, et ignore le reste", () => {
    assert.equal(lireCriteres({ langue: "en" }).langue, "en");
    assert.equal(lireCriteres({ langue: "DE" }).langue, "de");
    assert.equal(lireCriteres({ langue: "fra" }).langue, null);
    assert.equal(lireCriteres({ langue: "f1" }).langue, null);
    assert.equal(lireCriteres({ langue: "" }).langue, null);
  });

  it("ramène une page invalide à la page 1", () => {
    for (const page of ["0", "-2", "1.5", "abc", "", "1e3", "100001", "9999999"]) {
      assert.equal(lireCriteres({ page }).page, 1, `page=${page}`);
    }
    assert.equal(lireCriteres({ page: "100000" }).page, 100000);
    assert.equal(lireCriteres({ page: " 3 " }).page, 3);
  });

  it("prend la première valeur d'un paramètre répété", () => {
    assert.deepEqual(lireCriteres({ q: ["a", "b"], langue: ["en", "fr"], page: ["3", "4"] }), {
      q: "a",
      langue: "en",
      page: 3,
    });
  });

  it("écrit la forme canonique : q, langue, page, page 1 omise", () => {
    assert.equal(chaineCanonique({ q: "phare", langue: "fr", page: 1 }), "q=phare&langue=fr");
    assert.equal(chaineCanonique({ page: 3, langue: "en" }), "langue=en&page=3");
    assert.equal(urlCatalogue({}), "/");
    assert.equal(urlCatalogue({ q: "île & mer" }), "/?q=%C3%AEle+%26+mer");
  });

  it("ne redirige pas une URL déjà canonique", () => {
    assert.equal(redirectionCanonique({}), null);
    assert.equal(redirectionCanonique({ q: "phare" }), null);
    assert.equal(redirectionCanonique({ q: "le phare", langue: "fr", page: "2" }), null);
  });

  it("redirige une URL non canonique vers sa forme canonique", () => {
    const cas = [
      [{ q: "" }, "/"],
      [{ q: "  phare " }, "/?q=phare"],
      [{ langue: "FR" }, "/?langue=fr"],
      [{ langue: "xyz" }, "/"],
      [{ page: "1" }, "/"],
      [{ page: "0" }, "/"],
      [{ page: "abc", q: "phare" }, "/?q=phare"],
      [{ page: "2", q: "phare" }, "/?q=phare&page=2"],
      [{ q: "phare", tri: "titre" }, "/?q=phare"],
      [{ q: ["phare", "mer"] }, "/?q=phare"],
    ];
    for (const [recus, attendue] of cas) {
      assert.equal(redirectionCanonique(recus), attendue, JSON.stringify(recus));
    }
  });
});

describe("redirection canonique dans proxy.ts (F6)", () => {
  it("lit les paramètres d'une adresse comme les searchParams d'une page", () => {
    assert.deepEqual(parametresDe(new URLSearchParams("q=phare&q=mer&langue=fr")), {
      q: ["phare", "mer"],
      langue: "fr",
    });
    assert.deepEqual(parametresDe(new URLSearchParams("")), {});
  });

  it("redirige « / » non canonique, et lui seul", () => {
    assert.equal(redirectionCatalogue("/", new URLSearchParams("q=PHARE&page=1")), "/?q=PHARE");
    assert.equal(redirectionCatalogue("/", new URLSearchParams("langue=FR")), "/?langue=fr");
    assert.equal(redirectionCatalogue("/", new URLSearchParams("q=phare&q=mer")), "/?q=phare");
    assert.equal(redirectionCatalogue("/", new URLSearchParams("q=phare")), null);
    assert.equal(redirectionCatalogue("/", new URLSearchParams("")), null);
    assert.equal(redirectionCatalogue("/demandes", new URLSearchParams("x=1")), null);
    assert.equal(redirectionCatalogue("/livres/abc", new URLSearchParams("page=1")), null);
  });
});

describe("titre du document du catalogue (F6)", () => {
  it("nomme la page, et la recherche s'il y en a une", () => {
    assert.equal(titreCatalogue(lireCriteres({})), "Catalogue");
    assert.equal(titreCatalogue(lireCriteres({ langue: "en", page: "2" })), "Catalogue");
    assert.equal(titreCatalogue(lireCriteres({ q: "  le phare " })), "«\u00a0le phare\u00a0» · Catalogue");
  });
});

describe("pagination du catalogue", () => {
  it("affiche 12 livres par page, dans la limite du contrat", () => {
    assert.equal(TAILLE_PAGE, 12);
    assert.ok(TAILLE_PAGE <= 100);
  });

  it("compte les pages, une au moins", () => {
    assert.equal(nombrePages(0), 1);
    assert.equal(nombrePages(12), 1);
    assert.equal(nombrePages(13), 2);
    assert.equal(nombrePages(30), 3);
    assert.equal(nombrePages(30, 20), 2);
  });

  it("choisit les numéros affichés, avec des ellipses", () => {
    assert.deepEqual(pagesAffichees(1, 1), [1]);
    assert.deepEqual(pagesAffichees(1, 3), [1, 2, 3]);
    assert.deepEqual(pagesAffichees(1, 10), [1, 2, "ellipse", 10]);
    assert.deepEqual(pagesAffichees(3, 10), [1, 2, 3, 4, "ellipse", 10]);
    assert.deepEqual(pagesAffichees(4, 10), [1, 2, 3, 4, 5, "ellipse", 10]);
    assert.deepEqual(pagesAffichees(5, 10), [1, "ellipse", 4, 5, 6, "ellipse", 10]);
    assert.deepEqual(pagesAffichees(10, 10), [1, "ellipse", 9, 10]);
  });
});
