// Structure de app/ (F6) : les quatre états de chaque page et les vrais 404.
// - chaque page.tsx a son loading.tsx, dans son dossier ;
// - chaque page est sous un error.tsx (le sien ou celui d'un dossier parent), et la liste
//   des error.tsx est celle de la charte (section 16) : racine, livre, demandes, enseignant ;
// - aucun loading.tsx n'enveloppe un layout qui appelle notFound() : un loading.tsx
//   enveloppe les layouts des dossiers enfants, et le flux partirait avant la vérification
//   (une page introuvable répondrait 200). Documentation de Next.js 16 : loading.md.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const APP = fileURLToPath(new URL("../app", import.meta.url));

function fichiers(dossier) {
  return readdirSync(dossier, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? fichiers(join(dossier, e.name)) : [join(dossier, e.name)],
  );
}

const tous = fichiers(APP);
const nommes = (nom) => tous.filter((f) => f.endsWith(`${sep}${nom}`));
const rel = (f) => relative(APP, f).split(sep).join("/");

/** Dossiers de `dossier` jusqu'à app/ compris, du plus proche au plus lointain. */
function ancetres(dossier) {
  const liste = [];
  for (let d = dossier; d.startsWith(APP); d = dirname(d)) {
    liste.push(d);
    if (d === dirname(d)) break;
  }
  return liste;
}

describe("structure de app/ (F6)", () => {
  const pages = nommes("page.tsx");

  it("trouve les huit pages", () => {
    assert.equal(pages.length, 8, pages.map(rel).join(", "));
  });

  it("donne un loading.tsx à chaque page, dans son dossier", () => {
    for (const page of pages) {
      assert.ok(existsSync(join(dirname(page), "loading.tsx")), `loading.tsx manquant : ${rel(page)}`);
    }
  });

  it("place chaque page sous un error.tsx", () => {
    for (const page of pages) {
      const trouve = ancetres(dirname(page)).some((d) => existsSync(join(d, "error.tsx")));
      assert.ok(trouve, `aucun error.tsx au-dessus de ${rel(page)}`);
    }
    assert.ok(existsSync(join(APP, "global-error.tsx")), "global-error.tsx manquant");
  });

  it("garde la liste attendue des error.tsx : racine, livre, demandes, enseignant", () => {
    assert.deepEqual(
      nommes("error.tsx").map(rel).sort(),
      ["demandes/error.tsx", "enseignant/error.tsx", "error.tsx", "livres/[id]/error.tsx"],
    );
  });

  it("n'enveloppe aucun layout de vérification dans un loading.tsx", () => {
    const verifications = nommes("layout.tsx").filter((f) => /\bnotFound\(\)/.test(readFileSync(f, "utf8")));
    assert.ok(verifications.length >= 3, "les trois layouts de vérification");
    for (const layout of verifications) {
      // Le loading.tsx du dossier du layout est sous lui : seuls les dossiers parents comptent.
      for (const d of ancetres(dirname(dirname(layout)))) {
        assert.ok(!existsSync(join(d, "loading.tsx")), `${rel(join(d, "loading.tsx"))} enveloppe ${rel(layout)}`);
      }
    }
  });
});
