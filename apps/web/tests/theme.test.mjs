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
  ["foreground", "muted"],
  ["foreground", "accent"],
  ["card-foreground", "card"],
  ["muted-foreground", "background"],
  ["muted-foreground", "card"],
  ["muted-foreground", "muted"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["accent-foreground", "accent"],
  ["mise-en-avant-foreground", "mise-en-avant"],
  ["mise-en-avant-texte", "background"],
  ["mise-en-avant-texte", "card"],
  ["primary", "background"],
  ["primary", "card"],
  ["destructive", "background"],
  ["destructive", "card"],
  ["ring", "background"],
];
// Éléments non textuels (focus, bord des champs) : 3:1 au moins.
const couplesGraphiques = [
  ["ring", "background"],
  ["ring", "card"],
  ["input", "background"],
  ["input", "card"],
];

describe("thème MOZART", () => {
  it("reprend les couleurs imposées dans le thème clair", () => {
    // Conversions OKLCH de #0E3B43, #1F7A8C, #EAF2F2 et #E8743B.
    assert.equal(clair.primary, "oklch(0.326 0.049 211.9)");
    assert.equal(clair.ring, "oklch(0.536 0.085 214.3)");
    assert.equal(clair.accent, "oklch(0.955 0.009 197)");
    assert.equal(clair["mise-en-avant"], "oklch(0.685 0.16 44.7)");
  });

  it("déclare --mise-en-avant et sa variante de texte dans @theme inline", () => {
    assert.match(themeInline, /--color-mise-en-avant:\s*var\(--mise-en-avant\);/);
    assert.match(themeInline, /--color-mise-en-avant-texte:\s*var\(--mise-en-avant-texte\);/);
  });

  it("garde le signet orange visible sur la nuit (3:1 au moins en sombre)", () => {
    // En clair, #E8743B n'atteint que 2,8:1 sur le papier : la charte interdit qu'il
    // porte seul une information. En sombre, il doit tenir 3:1 comme élément graphique.
    for (const fond of ["background", "card"]) {
      const r = contraste(sombre["mise-en-avant"], sombre[fond]);
      assert.ok(r >= 3, `mise-en-avant sur ${fond} : ${r.toFixed(2)}:1 < 3:1`);
    }
  });

  it("rend lisible le texte de chaque toile de couverture", () => {
    for (const toile of ["encre", "petrole", "ardoise", "sarcelle", "rouille"]) {
      const r = contraste(clair.dorure, clair[`toile-${toile}`]);
      assert.ok(r >= 4.5, `dorure sur toile ${toile} : ${r.toFixed(2)}:1 < 4,5:1`);
    }
    for (const fond of ["toile-velin", "toile-velin-bandeau"]) {
      const r = contraste(clair["encre-velin"], clair[fond]);
      assert.ok(r >= 4.5, `encre sur ${fond} : ${r.toFixed(2)}:1 < 4,5:1`);
    }
  });

  it("affiche l'auteur en pleine couleur, lisible sur chaque toile", () => {
    // Une opacité sur l'auteur ferait baisser son contraste sans que les jetons le montrent.
    const auteur = blocApres(".couverture-auteur {");
    assert.doesNotMatch(auteur, /opacity/, "l'auteur de la couverture ne doit pas être atténué");
    const couples = [
      ...["encre", "petrole", "ardoise", "sarcelle", "rouille"].map((t) => ["dorure", `toile-${t}`]),
      ["encre-velin", "toile-velin"],
    ];
    for (const [texte, toile] of couples) {
      const r = contraste(clair[texte], clair[toile]);
      assert.ok(r >= 4.5, `auteur (${texte}) sur ${toile} : ${r.toFixed(2)}:1 < 4,5:1`);
    }
  });

  it("distingue les toiles sombres par leur valeur (0,08 d'écart au moins)", () => {
    const valeur = (nom) => Number(clair[`toile-${nom}`].match(/oklch\(\s*([\d.]+)/)[1]);
    const valeurs = ["encre", "petrole", "ardoise", "sarcelle"].map(valeur);
    for (let i = 1; i < valeurs.length; i++) {
      const ecart = valeurs[i] - valeurs[i - 1];
      assert.ok(ecart >= 0.08, `écart de valeur ${ecart.toFixed(3)} < 0,08 entre deux toiles`);
    }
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
        "mise-en-avant-texte",
        "input",
        "destructive",
      ]) {
        assert.ok(theme[v], `--${v} manquante en ${nom}`);
      }
    });

    it(`donne au texte de lecture 7:1 au moins en ${nom} (niveau AAA)`, () => {
      // Un chapitre se lit longtemps : le texte du lecteur vise le niveau AAA (7:1).
      for (const fond of ["background", "card", "papier-lecture"]) {
        assert.ok(theme[fond], `--${fond} manquante en ${nom}`);
        assert.ok(theme["lecture-encre"], `--lecture-encre manquante en ${nom}`);
        const r = contraste(theme["lecture-encre"], theme[fond]);
        assert.ok(r >= 7, `lecture-encre sur ${fond} : ${r.toFixed(2)}:1 < 7:1`);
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
  it("rend lisible chaque badge de statut des demandes, dans les deux thèmes (F4)", () => {
    // Texte du badge sur son fond : 4,5:1. « En cours » : plein orange, texte d'encre très
    // sombre (jamais de texte orange sur le papier) ; « Terminée » : plein pétrole ;
    // « En attente » et « Échec » : texte et filet sur le papier ou la feuille.
    const pleins = [
      ["mise-en-avant-foreground", "mise-en-avant"],
      ["primary-foreground", "primary"],
    ];
    for (const [nom, theme] of [["clair", clair], ["sombre", sombre]]) {
      for (const [texte, fond] of pleins) {
        const r = contraste(theme[texte], theme[fond]);
        assert.ok(r >= 4.5, `${nom} : ${texte} sur ${fond} : ${r.toFixed(2)}:1 < 4,5:1`);
      }
      for (const texte of ["muted-foreground", "destructive"]) {
        for (const fond of ["background", "card"]) {
          const r = contraste(theme[texte], theme[fond]);
          assert.ok(r >= 4.5, `${nom} : ${texte} sur ${fond} : ${r.toFixed(2)}:1 < 4,5:1`);
        }
      }
    }
    // Le badge « en cours » ne prend jamais le texte orange.
    const enCours = blocApres('.badge-statut[data-statut="en_cours"] {');
    assert.match(enCours, /color:\s*var\(--mise-en-avant-foreground\)/);
    assert.match(enCours, /background-color:\s*var\(--mise-en-avant\)/);
  });

  it("garde visible le filet du badge « En attente », 3:1 dans les deux thèmes (F4)", () => {
    // Élément non textuel (WCAG 1.4.11) : le filet du badge vide « En attente » délimite le
    // badge ; il prend la couleur du texte (currentColor), soit --muted-foreground.
    const badge = blocApres('.badge-statut[data-slot="badge"] {');
    assert.match(badge, /border:\s*1px solid currentColor/);
    const enAttente = blocApres('.badge-statut[data-statut="en_attente"] {');
    assert.match(enAttente, /color:\s*var\(--muted-foreground\)/);
    assert.doesNotMatch(enAttente, /border-color/);
    for (const [nom, theme] of [["clair", clair], ["sombre", sombre]]) {
      for (const fond of ["background", "card"]) {
        const r = contraste(theme["muted-foreground"], theme[fond]);
        assert.ok(r >= 3, `${nom} : filet en_attente sur ${fond} : ${r.toFixed(2)}:1 < 3:1`);
      }
    }
  });

  it("garde lisible la zone de dépôt survolée, dans les deux thèmes (F5)", () => {
    // Pendant un glisser, la zone prend --accent : l'indication (encre douce) et le bouton
    // (encre) y restent à 4,5:1 ; le filet d'encre de la zone, à 3:1.
    const zone = blocApres(".zone-depot[data-survol] {");
    assert.match(zone, /background-color:\s*var\(--accent\)/);
    assert.match(zone, /border-color:\s*var\(--foreground\)/);
    for (const [nom, theme] of [["clair", clair], ["sombre", sombre]]) {
      for (const texte of ["muted-foreground", "foreground"]) {
        const r = contraste(theme[texte], theme.accent);
        assert.ok(r >= 4.5, `${nom} : ${texte} sur accent : ${r.toFixed(2)}:1 < 4,5:1`);
      }
      const r = contraste(theme.input, theme.card);
      assert.ok(r >= 3, `${nom} : filet de la zone sur la feuille : ${r.toFixed(2)}:1 < 3:1`);
    }
  });

  it("rend lisibles les statuts d'un livre, sans orange, dans les deux thèmes (F5)", () => {
    // Brouillon : filet et texte d'encre douce, sans fond (4,5:1 pour le texte, 3:1 pour le
    // filet, sur le papier et la feuille) ; disponible : plein pétrole (4,5:1).
    const brouillon = blocApres('.badge-statut[data-statut="brouillon"] {');
    assert.match(brouillon, /color:\s*var\(--muted-foreground\)/);
    assert.doesNotMatch(brouillon, /background-color|border-color|mise-en-avant/);
    const disponible = blocApres('.badge-statut[data-statut="disponible"] {');
    assert.match(disponible, /background-color:\s*var\(--primary\)/);
    assert.match(disponible, /color:\s*var\(--primary-foreground\)/);
    assert.doesNotMatch(disponible, /mise-en-avant/);
    for (const [nom, theme] of [["clair", clair], ["sombre", sombre]]) {
      for (const fond of ["background", "card"]) {
        const r = contraste(theme["muted-foreground"], theme[fond]);
        assert.ok(r >= 4.5, `${nom} : brouillon sur ${fond} : ${r.toFixed(2)}:1 < 4,5:1`);
      }
      const r = contraste(theme["primary-foreground"], theme.primary);
      assert.ok(r >= 4.5, `${nom} : disponible : ${r.toFixed(2)}:1 < 4,5:1`);
    }
  });
});
