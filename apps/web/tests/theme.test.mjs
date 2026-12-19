// Tests du thème MOZART (app/globals.css), avec le lanceur intégré de Node.
// Ils vérifient les couleurs imposées et les contrastes WCAG 2.2 AA (ENF-09).
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Fins de ligne normalisées : sous Windows, Git peut extraire le fichier en CRLF
// (core.autocrlf), et les marqueurs cherchés plus bas contiennent des « \n ».
const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8").replace(
  /\r\n/g,
  "\n",
);

// Extrait les variables d'un bloc « :root { ... } » (sans bloc imbriqué).
function variables(bloc) {
  const resultat = {};
  for (const [, nom, valeur] of bloc.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    resultat[nom] = valeur.trim();
  }
  return resultat;
}

function blocApres(marqueur) {
  const debut = css.indexOf(marqueur);
  assert.notEqual(debut, -1, `bloc introuvable : ${marqueur}`);
  const ouverture = css.indexOf("{", debut + marqueur.length - 1);
  const fermeture = css.indexOf("}", ouverture);
  return css.slice(ouverture + 1, fermeture);
}

const clair = variables(blocApres("\n:root {"));
const sombre = variables(
  blocApres("@media (prefers-color-scheme: dark) {\n  :root {"),
);
const themeInline = blocApres("@theme inline {");

// oklch(L C H) -> luminance relative WCAG.
function luminance(couleur) {
  const m = couleur.match(/^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)/);
  assert.ok(m, `couleur non OKLCH opaque : ${couleur}`);
  const [L, C, H] = m.slice(1).map(Number);
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const borne = (v) => Math.min(1, Math.max(0, v));
  const r = borne(4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s);
  const g = borne(-1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s);
  const bl = borne(-0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s);
  return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
}

function contraste(c1, c2) {
  const [haut, bas] = [luminance(c1), luminance(c2)].sort((x, y) => y - x);
  return (haut + 0.05) / (bas + 0.05);
}

// Couples texte/fond : 4,5:1 au moins.
const couplesTexte = [
  ["foreground", "background"],
  ["card-foreground", "card"],
  ["muted-foreground", "background"],
  ["muted-foreground", "muted"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["accent-foreground", "accent"],
  ["mise-en-avant-foreground", "mise-en-avant"],
  ["bandeau-foreground", "bandeau"],
  ["primary", "background"],
  ["ring", "background"],
];
// Éléments non textuels (focus, icônes) : 3:1 au moins.
const couplesGraphiques = [
  ["ring", "background"],
  ["bandeau-ring", "bandeau"],
  ["mise-en-avant", "bandeau"],
];

describe("thème MOZART", () => {
  it("reprend les couleurs imposées dans le thème clair", () => {
    // Conversions OKLCH de #0E3B43, #1F7A8C, #EAF2F2 et #E8743B.
    assert.equal(clair.primary, "oklch(0.326 0.049 211.9)");
    assert.equal(clair.ring, "oklch(0.536 0.085 214.3)");
    assert.equal(clair.accent, "oklch(0.955 0.009 197)");
    assert.equal(clair["mise-en-avant"], "oklch(0.685 0.16 44.7)");
  });

  it("déclare --mise-en-avant dans @theme inline", () => {
    assert.match(themeInline, /--color-mise-en-avant:\s*var\(--mise-en-avant\);/);
  });

  for (const [nom, theme] of [
    ["clair", clair],
    ["sombre", sombre],
  ]) {
    it(`définit toutes les variables MOZART en ${nom}`, () => {
      for (const v of [
        "primary",
        "ring",
        "accent",
        "mise-en-avant",
        "mise-en-avant-foreground",
        "bandeau",
        "bandeau-foreground",
        "bandeau-ring",
      ]) {
        assert.ok(theme[v], `--${v} manquante en ${nom}`);
      }
    });

    it(`respecte les contrastes WCAG AA en ${nom}`, () => {
      for (const [texte, fond] of couplesTexte) {
        const r = contraste(theme[texte], theme[fond]);
        assert.ok(r >= 4.5, `${texte} sur ${fond} : ${r.toFixed(2)}:1 < 4,5:1`);
      }
      for (const [motif, fond] of couplesGraphiques) {
        const r = contraste(theme[motif], theme[fond]);
        assert.ok(r >= 3, `${motif} sur ${fond} : ${r.toFixed(2)}:1 < 3:1`);
      }
    });
  }
});
