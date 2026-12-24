import { couper } from '../commun/couper.js';

/**
 * Longueur maximale d'une phrase. Un texte sans ponctuation est ainsi coupé en morceaux : le
 * résumé d'un chapitre de 2 Mo reste sous la taille que contenu accepte.
 */
export const PHRASE_MAX = 2000;
/** Une citation plus longue est découpée comme le reste du texte. */
const CITATION_MAX = 300;

/** Toujours suivies d'un nom : leur point ne finit pas la phrase, même avant une majuscule. */
const ABREVIATIONS = new Set(
  (
    'MM Mr Mrs Ms Mme Mmes Mlle Mlles Dr Pr Prof Mgr St Ste ' +
    'Sgt Capt Col Gen Lt Rev Hon cf Cf'
  ).split(' '),
);
/** Suivies d'un nombre, leur point ne finit pas la phrase : « p. 12 », mais pas « l'art. Il ». */
const AVANT_NOMBRE = new Set(
  'n no No p pp chap Chap fig Fig vol Vol art Art'.split(' '),
);

const REPERE = /[«“]|[.!?…]+/g;
/** Ce qui ferme la phrase après sa ponctuation. L'espace n'est admise que devant « » ». */
const FERMETURES = /(?: ?»|[”"’')\]])*/y;
/** Ce qui peut ouvrir la phrase suivante, avant sa première lettre. */
const OUVERTURES = /[\s«“"‘'([—–-]*/y;
const MINUSCULE = /\p{Ll}/u;
const CHIFFRE = /\p{Nd}/u;
const INITIALE = /^\p{Lu}$/u;
const PARLANT = /[\p{L}\p{N}]/u;

/**
 * Découpe un texte en phrases, dans l'ordre. Une ligne vide sépare toujours deux phrases ; un
 * simple retour à la ligne, jamais. Les séparateurs sans lettre ni chiffre (« * * * ») sont
 * écartés, sauf s'il n'y a rien d'autre.
 */
export function decouperEnPhrases(texte: string): string[] {
  const phrases = texte
    .split(/\n\s*\n/)
    .map((paragraphe) => paragraphe.replace(/\s+/g, ' ').trim())
    .filter((paragraphe) => paragraphe !== '')
    .flatMap(decouperParagraphe)
    .flatMap(limiter);
  const parlantes = phrases.filter((phrase) => PARLANT.test(phrase));
  return parlantes.length > 0 ? parlantes : phrases;
}

function decouperParagraphe(paragraphe: string): string[] {
  const phrases: string[] = [];
  let debut = 0;
  let finCitation = -1;
  for (const { 0: repere, index } of paragraphe.matchAll(REPERE)) {
    if (repere === '«' || repere === '“') {
      if (index > finCitation) {
        finCitation = fermeture(paragraphe, index, repere === '«' ? '»' : '”');
      }
      continue;
    }
    const fin = finDe(FERMETURES, paragraphe, index + repere.length);
    // Une citation courte reste entière : « Viens. Il est tard. »
    if (fin <= finCitation) continue;
    if (!finitLaPhrase(paragraphe, debut, index, repere, fin)) continue;
    phrases.push(paragraphe.slice(debut, fin).trim());
    debut = fin;
  }
  phrases.push(paragraphe.slice(debut).trim());
  return phrases.filter((phrase) => phrase !== '');
}

/** Position du guillemet fermant, ou -1 s'il est absent ou trop loin. */
function fermeture(texte: string, ouvrant: number, fermant: string): number {
  const place = texte.slice(ouvrant, ouvrant + CITATION_MAX).indexOf(fermant);
  return place === -1 ? -1 : ouvrant + place;
}

function finitLaPhrase(
  texte: string,
  debut: number,
  index: number,
  ponctuation: string,
  fin: number,
): boolean {
  if (fin === texte.length) return true;
  // « 3.14 », « exemple.org »
  if (texte[fin] !== ' ') return false;
  const suite = texte.codePointAt(finDe(OUVERTURES, texte, fin));
  const suivant = suite === undefined ? '' : String.fromCodePoint(suite);
  // « Viens ! » dit-il. ; des pommes, etc. et des poires ; il hésita… puis sortit
  if (MINUSCULE.test(suivant)) return false;
  if (ponctuation !== '.') return true;

  const mot = motAvant(texte, debut, index);
  if (INITIALE.test(mot) || ABREVIATIONS.has(mot)) return false;
  return !(AVANT_NOMBRE.has(mot) && CHIFFRE.test(suivant));
}

/** Le mot collé au point : « M » pour « M. », « J » pour « J.-J. ». */
function motAvant(texte: string, debut: number, index: number): string {
  // Le plus long mot cherché a cinq lettres : inutile de remonter plus loin.
  const avant = texte.slice(Math.max(debut, index - 8), index);
  return /[\p{L}\p{M}\p{N}]*$/u.exec(avant)?.[0] ?? '';
}

/** Fin du motif lu à partir de « depart ». Le motif a le drapeau y et accepte le vide. */
function finDe(motif: RegExp, texte: string, depart: number): number {
  motif.lastIndex = depart;
  motif.test(texte);
  return motif.lastIndex;
}

function limiter(phrase: string): string[] {
  const morceaux: string[] = [];
  let reste = phrase;
  while (reste.length > PHRASE_MAX) {
    const morceau = couper(reste, PHRASE_MAX);
    if (morceau === '') break;
    morceaux.push(morceau);
    reste = reste.slice(morceau.length).trimStart();
  }
  return reste === '' ? morceaux : [...morceaux, reste];
}
