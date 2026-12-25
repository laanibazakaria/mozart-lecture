// Lecture du HTML des pages Wikisource, sans dépendance : un petit analyseur qui suit
// l'imbrication des balises, assez pour le HTML bien formé que produit MediaWiki.

const VIDES = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta',
  'param', 'source', 'track', 'wbr']);
const BLOCS = new Set(['address', 'article', 'blockquote', 'center', 'dd', 'div', 'dl', 'dt',
  'figcaption', 'li', 'ol', 'p', 'pre', 'section', 'table', 'tr', 'ul']);
const TITRES = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
const BALISES_IGNOREES = new Set(['audio', 'figure', 'math', 'noscript', 'script', 'style', 'video']);
// Ce que Wikisource n'exporte pas (bandeaux, navigation), les numéros de page, les appels et
// les listes de notes, les liens de modification.
const CLASSES_IGNOREES = ['ws-noexport', 'ws-pagenum', 'pagenum', 'reference', 'references',
  'mw-editsection', 'noprint', 'mw-cite-backlink', 'mw-empty-elt'];

const ENTITES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', laquo: '«', raquo: '»',
  rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', mdash: '—', ndash: '–',
  shy: '', thinsp: '\u2009', oelig: 'œ', OElig: 'Œ', aelig: 'æ', AElig: 'Æ', eacute: 'é',
  egrave: 'è', agrave: 'à', ccedil: 'ç', ecirc: 'ê', ocirc: 'ô', ucirc: 'û', icirc: 'î',
};

export function decoderEntites(texte) {
  return texte.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (tout, nom) => {
    if (nom[0] === '#') {
      const code = nom[1] === 'x' || nom[1] === 'X' ? parseInt(nom.slice(2), 16) : Number(nom.slice(1));
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : tout;
    }
    return ENTITES[nom] ?? tout;
  });
}

const attribut = (attributs, nom) => {
  const m = new RegExp(`\\b${nom}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i').exec(attributs);
  return m ? decoderEntites(m[2] ?? m[3] ?? '') : null;
};
const classes = (attributs) => (attribut(attributs, 'class') ?? '').split(/\s+/).filter(Boolean);

/**
 * Parcourt le HTML et appelle visiter(jeton) pour chaque balise ouvrante, fermante ou texte.
 * Chaque jeton connaît la pile des balises ouvertes ; une balise ouverte sans être fermée
 * (rare chez MediaWiki) est fermée par la fermeture de son parent.
 */
function parcourir(html, visiter) {
  const pile = [];
  const motif = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b((?:"[^"]*"|'[^']*'|[^'">])*)>|([^<]+)|</g;
  for (const m of html.matchAll(motif)) {
    const [tout, fermante, nomBrut, attributs = '', texte] = m;
    if (tout.startsWith('<!--')) continue;
    if (texte !== undefined || tout === '<') {
      visiter({ type: 'texte', texte: texte ?? '<', pile });
      continue;
    }
    const nom = nomBrut.toLowerCase();
    if (fermante) {
      const i = pile.findLastIndex((b) => b.nom === nom);
      if (i === -1) continue;
      while (pile.length > i) visiter({ type: 'fermante', balise: pile.pop(), pile });
      continue;
    }
    const balise = { nom, attributs, classes: classes(attributs) };
    const autoFermee = VIDES.has(nom) || /\/\s*$/.test(attributs);
    visiter({ type: 'ouvrante', balise, pile, autoFermee });
    if (!autoFermee) pile.push(balise);
    else visiter({ type: 'fermante', balise, pile });
  }
}

const estIgnoree = (b) => BALISES_IGNOREES.has(b.nom)
  || b.classes.some((c) => CLASSES_IGNOREES.includes(c))
  || /display\s*:\s*none/i.test(attribut(b.attributs, 'style') ?? '');

/**
 * Le texte lisible d'un fragment HTML : un paragraphe par bloc, séparés par une ligne vide.
 * Avec { titres: true }, les intertitres h2 à h6 deviennent des lignes « ## Titre » ; sinon
 * ils sont retirés (sur une page de chapitre, ils répètent le titre du chapitre).
 */
export function htmlVersTexte(html, { titres = false } = {}) {
  const morceaux = [];
  let ignore = 0; // profondeur dans une balise ignorée
  let titre = null; // texte de l'intertitre en cours
  parcourir(html, ({ type, balise, texte, autoFermee }) => {
    if (type === 'ouvrante') {
      if (ignore > 0 || estIgnoree(balise)) {
        if (!autoFermee) ignore += 1;
        return;
      }
      if (TITRES.has(balise.nom)) titre = [];
      else if (balise.nom === 'br') (titre ?? morceaux).push('\n');
      else if (BLOCS.has(balise.nom)) (titre ?? morceaux).push('\n\n');
      else if (balise.nom === 'td' || balise.nom === 'th') (titre ?? morceaux).push(' ');
      return;
    }
    if (type === 'fermante') {
      if (ignore > 0) {
        if (!VIDES.has(balise.nom) && !/\/\s*$/.test(balise.attributs)) ignore -= 1;
        return;
      }
      if (TITRES.has(balise.nom) && titre) {
        const ligne = titre.join('').replace(/\s+/g, ' ').trim();
        if (titres && ligne && balise.nom !== 'h1') morceaux.push(`\n\n## ${ligne}\n\n`);
        titre = null;
      } else if (BLOCS.has(balise.nom)) (titre ?? morceaux).push('\n\n');
      return;
    }
    if (ignore === 0) (titre ?? morceaux).push(decoderEntites(texte).replace(/[ \t\r\n]+/g, ' '));
  });
  return morceaux
    .join('')
    .split('\n')
    .map((ligne) => ligne.replace(/ {2,}/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Le HTML intérieur du premier élément qui vérifie predicat(balise), ou null. Sert à lire
 * une zone précise : le sommaire, les données « ws-data » de Wikisource.
 */
export function contenuDe(html, predicat) {
  let debut = null;
  let profondeur = 0;
  let resultat = null;
  const motif = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
  for (const m of html.matchAll(motif)) {
    const [tout, fermante, nomBrut, attributs = ''] = m;
    if (tout.startsWith('<!--')) continue;
    const nom = nomBrut.toLowerCase();
    if (VIDES.has(nom) || /\/\s*$/.test(attributs)) continue;
    if (debut === null) {
      if (!fermante && predicat({ nom, attributs, classes: classes(attributs) })) {
        debut = m.index + tout.length;
        profondeur = 1;
      }
      continue;
    }
    profondeur += fermante ? -1 : 1;
    if (profondeur === 0) {
      resultat = html.slice(debut, m.index);
      break;
    }
  }
  return resultat;
}

export const avecClasse = (nom) => (balise) => balise.classes.includes(nom);

/** Le texte brut d'un fragment, sur une ligne. */
export const texteBrut = (html) => decoderEntites(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

/**
 * Les liens d'un fragment, dans l'ordre du document : [{ href, texte, ligne }], où ligne est
 * le texte entier de l'élément de liste qui contient le lien (« Chapitre I - Où... »).
 */
export function liens(html) {
  const resultat = [];
  const elementsDeListe = [...html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)]
    .map((m) => ({ debut: m.index, fin: m.index + m[0].length, texte: texteBrut(m[1]) }));
  for (const m of html.matchAll(/<a\b((?:"[^"]*"|'[^']*'|[^'">])*)>([\s\S]*?)<\/a>/gi)) {
    const href = attribut(m[1], 'href');
    if (!href) continue;
    const li = elementsDeListe.find((e) => e.debut <= m.index && m.index < e.fin);
    const texte = texteBrut(m[2]);
    resultat.push({ href, texte, ligne: li?.texte ?? texte });
  }
  return resultat;
}
