// Mise en forme du texte d'un livre pour l'import dans MOZART (docs/contrats/api.md) :
// une page de titre, puis une ligne « ## Titre » par chapitre. Module pur, sans réseau.

export const TAILLE_MAX_FICHIER = 2 * 1024 * 1024; // 2 Mo, la limite du contrat
export const MOTS_MIN_CHAPITRE = 30; // en dessous, ce n'est pas un vrai chapitre (sommaire...)
export const MOTS_PAR_PARTIE = 3000; // découpage de secours d'un texte sans chapitres

export const compterMots = (texte) => texte.split(/\s+/).filter(Boolean).length;

// Nombre romain non vide, de I à MMMCMXCIX.
const ROMAIN = '(?=[MDCLXVI])M{0,3}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})';
const ORDINAL = 'PREMIER|PREMIÈRE|Premier|Première|premier|première|UNIQUE|Unique|unique';
const NUMERO = `(?:${ROMAIN}|\\d{1,3}|${ORDINAL})`;
const MOT_CHAPITRE = '(?:CHAPITRE|Chapitre|CHAPTER|Chapter|CHAP\\.|Chap\\.)';
const MOT_PARTIE = '(?:LIVRE|Livre|PARTIE|Partie|BOOK|Book|PART|Part)'; // pas TOME : l'édition
const MOT_ANNEXE = '(?:PRÉFACE|PREFACE|Préface|AVANT-PROPOS|Avant-propos|INTRODUCTION|PROLOGUE'
  + '|Prologue|ÉPILOGUE|EPILOGUE|Épilogue|CONCLUSION)';

// Un titre réduit à son numéro (« CHAPITRE III », « XII. », « 4 ») : son sous-titre suit souvent.
const TITRE_NU = new RegExp(`^(?:${MOT_CHAPITRE}\\s+)?${NUMERO}\\.?$`);
// « LIVRE PREMIER », « DEUXIÈME PARTIE », « Livre 2 » : pas « Partie de cartes » ni « Part of ».
const TITRE_DE_PARTIE = new RegExp(`^(?:(?:${ORDINAL}|[A-ZÉ]+(?:IÈME|ième))\\s+${MOT_PARTIE}`
  + `|${MOT_PARTIE}\\s+${NUMERO})(?:[.,:]|\\s|$)`);
const DEBUTS_DE_TITRE = [
  new RegExp(`^${MOT_CHAPITRE}\\s+${NUMERO}(?:[.,:—\\[-]|\\s|$)`),
  TITRE_DE_PARTIE,
  new RegExp(`^${ROMAIN}\\.?(?:\\[\\d+\\])?$`),
  // « IV. La loge n° 5 », mais pas « M. Faure », « MM. Richard » ni « C. Dupont ».
  new RegExp(`^(?!(?:[MDCL]|MM)\\.)${ROMAIN}\\.\\s+\\S`),
  new RegExp(`^${MOT_ANNEXE}(?:[.,:—-]|\\s|$)`),
];

const normaliserEspaces = (texte) => texte.replace(/[ \t]+/g, ' ').trim();

/** Coupe un texte en blocs séparés par des lignes vides ; chaque bloc garde ses lignes. */
function blocs(texte) {
  return texte
    .replace(/\r\n?/g, '\n')
    .split(/\n[ \t]*\n/)
    .map((bloc) => bloc.split('\n').map((l) => l.trim()).filter(Boolean))
    .filter((lignes) => lignes.length > 0);
}

/**
 * Remet en paragraphes les lignes coupées à 70 colonnes d'un texte Gutenberg. Les vers et
 * les dialogues courts gardent leurs retours à la ligne.
 */
function reformerParagraphe(lignes) {
  const moyenne = lignes.reduce((total, l) => total + l.length, 0) / lignes.length;
  return lignes.length > 1 && moyenne >= 45 ? normaliserEspaces(lignes.join(' ')) : lignes.join('\n');
}

const VALEURS_ROMAINES = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
export function valeurRomaine(chiffres) {
  let total = 0;
  for (let i = 0; i < chiffres.length; i += 1) {
    const v = VALEURS_ROMAINES[chiffres[i]];
    total += v < (VALEURS_ROMAINES[chiffres[i + 1]] ?? 0) ? -v : v;
  }
  return total;
}

function estDebutDeTitre(lignes) {
  const texte = lignes.join(' ');
  if (lignes.length > 4 || texte.length > 250) return false;
  if (!DEBUTS_DE_TITRE.some((re) => re.test(lignes[0]))) return false;
  // « MDCCCXXIX. » est une date de page de titre, pas le chapitre 1829.
  const romain = /^([MDCLXVI]+)\.?(?:\s|\[|$)/.exec(lignes[0]);
  return !romain || valeurRomaine(romain[1]) <= 300;
}

/** Un sous-titre court qui suit un titre nu : « EST-CE LE FANTÔME ? », pas « Il pleuvait. » */
function estSousTitre(lignes) {
  const texte = normaliserEspaces(lignes.join(' '));
  if (lignes.length > 4 || texte.length > 300 || estDebutDeTitre(lignes)) return false;
  const lettres = texte.replace(/[^\p{L}]/gu, '');
  // Un sous-titre en capitales peut tenir sur quatre lignes ; sinon, une seule, sans point.
  if (lettres.length > 0 && lettres === lettres.toLocaleUpperCase('fr')) return true;
  return lignes.length === 1 && texte.length <= 100 && !/[.:;,]$/.test(texte);
}

export function raccourcir(texte, max) {
  return texte.length <= max ? texte : `${texte.slice(0, max - 1).trimEnd()}…`;
}

/**
 * Repère les chapitres d'un texte brut. Renvoie [{ titre, texte }], ou [] si le texte n'en
 * a pas au moins deux : il faut alors le découper en parties (decouperEnParties).
 */
export function decouperChapitres(texte) {
  const liste = blocs(texte);
  const bruts = [];
  for (let i = 0; i < liste.length; i += 1) {
    const lignes = liste[i];
    if (!estDebutDeTitre(lignes)) {
      bruts.at(-1)?.paragraphes.push(reformerParagraphe(lignes)); // avant : page de titre
      continue;
    }
    let titre = normaliserEspaces(lignes.join(' '));
    if (TITRE_NU.test(titre) && liste[i + 1] && estSousTitre(liste[i + 1])) {
      titre = `${titre.replace(/\.$/, '')}. ${normaliserEspaces(liste[i + 1].join(' '))}`;
      i += 1;
    }
    bruts.push({ titre, paragraphes: [] });
  }

  // Les « chapitres » presque vides sont des entrées de sommaire ou des titres de partie :
  // un titre de partie passe devant le titre du chapitre suivant, le reste est écarté.
  const chapitres = [];
  let prefixe = '';
  for (const { titre, paragraphes } of bruts) {
    const corps = paragraphes.join('\n\n').trim();
    if (compterMots(corps) < MOTS_MIN_CHAPITRE) {
      if (TITRE_DE_PARTIE.test(titre) && !corps) prefixe = `${titre} · `;
      else if (corps && chapitres.length > 0) chapitres.at(-1).texte += `\n\n${corps}`;
      continue;
    }
    chapitres.push({ titre: raccourcir(prefixe + titre, 150), texte: corps });
    prefixe = '';
  }
  return chapitres.length >= 2 ? chapitres : [];
}

/** Découpage de secours : des parties d'environ MOTS_PAR_PARTIE mots, entre deux paragraphes. */
export function decouperEnParties(texte, motsParPartie = MOTS_PAR_PARTIE) {
  const parties = [];
  let courante = [];
  let mots = 0;
  for (const lignes of blocs(texte)) {
    const paragraphe = reformerParagraphe(lignes);
    courante.push(paragraphe);
    mots += compterMots(paragraphe);
    if (mots >= motsParPartie) {
      parties.push(courante);
      courante = [];
      mots = 0;
    }
  }
  // Un reste trop court rejoint la partie précédente.
  if (courante.length > 0) {
    if (parties.length > 0 && mots < motsParPartie / 3) parties.at(-1).push(...courante);
    else parties.push(courante);
  }
  return parties.map((p, i) => ({ titre: `Partie ${i + 1}`, texte: p.join('\n\n') }));
}

/** Chapitres d'un texte brut : les vrais s'il en a, sinon des parties. */
export function chapitresDe(texte) {
  const chapitres = decouperChapitres(texte);
  return chapitres.length > 0 ? chapitres : decouperEnParties(texte);
}

/**
 * Retire l'en-tête et la licence de Project Gutenberg, qui entourent le texte entre les
 * lignes « *** START OF ... *** » et « *** END OF ... *** ».
 */
export function retirerLicenceGutenberg(texte) {
  const t = texte.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const debut = /^\*{3} ?START OF (?:THE|THIS) PROJECT GUTENBERG E(?:-?BOOK|TEXT).*$/im.exec(t);
  const fin = /^\*{3} ?END OF (?:THE|THIS) PROJECT GUTENBERG E(?:-?BOOK|TEXT)/im.exec(t);
  const de = debut ? debut.index + debut[0].length : 0;
  const a = fin && fin.index > de ? fin.index : t.length;
  return t
    .slice(de, a)
    .replace(/^\s*(?:Produced by|This file was produced|E-text prepared by)[\s\S]*?\n[ \t]*\n/i, '')
    .trim();
}

/**
 * « Leroux, Gaston » devient « Gaston Leroux » ; « Tolstoy, Leo, graf », « Leo Tolstoy » ;
 * « Hugo, Victor, 1802-1885; Autre » (catalogue hors ligne), « Victor Hugo ».
 */
export function auteurLisible(nom) {
  const premier = nom.split(';')[0].replace(/\s*\([^)]*\)/g, '');
  const [famille, prenom] = premier.split(',').map((s) => s.trim()).filter((s) => s && !/\d/.test(s));
  return normaliserEspaces(prenom ? `${prenom} ${famille}` : famille ?? 'Anonyme');
}

/** Les titres du catalogue Gutenberg gardent des codes MARC : « Lucifer : $b roman moderne ». */
export function titreLisible(titre) {
  const propre = titre.replace(/\s*\$[a-z]\s*/g, ' ').replace(/\s+:/g, ' :');
  return raccourcir(normaliserEspaces(propre.replace(/\s*\n\s*/g, ' ')), 200);
}

/**
 * Le fichier à envoyer à MOZART. Une ligne de texte qui commencerait par « ## » ouvrirait
 * un chapitre : on lui retire ses dièses.
 */
export function construireFichier({ titre, auteur, source }, chapitres) {
  const proteger = (texte) => texte.replace(/^#+[ \t]/gm, '');
  const enTete = [titre, auteur, source].filter(Boolean).join('\n');
  const corps = chapitres
    .map((c) => {
      const titreChapitre = normaliserEspaces(c.titre.replace(/\n/g, ' ')) || 'Sans titre';
      return `## ${titreChapitre}\n${proteger(c.texte).trim()}`;
    })
    .join('\n\n');
  return `${enTete}\n\n${corps}\n`;
}

export const tailleOctets = (texte) => Buffer.byteLength(texte, 'utf8');
