// Typographie des textes affichés (interface, titres, auteurs) : à l'affichage seulement,
// jamais dans les données envoyées à la passerelle.
// Fonctions pures, sans import : testées directement par Node (tests/typographie.test.mjs).

export const ESPACE_FINE = "\u202F"; // espace fine insécable
export const ESPACE_INSECABLE = "\u00A0";
export const APOSTROPHE = "\u2019"; // ’
export const GUILLEMET_OUVRANT_ANGLAIS = "\u201C"; // “
export const GUILLEMET_FERMANT_ANGLAIS = "\u201D"; // ”

const ESPACES = "[ \\u00A0\\u202F]";

// Apostrophe typographique, valable en français comme en anglais : « l'enfance » devient
// « l’enfance ». Sert seule pour un texte qui n'est pas en français.
export function apostrophes(texte: string): string {
  return texte.replace(/'/g, APOSTROPHE);
}

// Composition française complète : apostrophes, espace fine insécable avant ; : ! ?, et
// espaces insécables à l'intérieur des guillemets « ».
export function typographier(texte: string): string {
  return (
    apostrophes(texte)
      // Avant ; : ! ? qui suivent un mot ou un guillemet, et qui terminent un membre de
      // phrase (suivis d'un blanc, d'un guillemet ou de la fin) : « 10:30 » reste intact.
      // Les groupes ?! et !? ne reçoivent qu'une espace fine, avant le groupe.
      .replace(
        new RegExp(
          `([\\p{L}\\p{N}»)\\]])${ESPACES}?(\\?!|!\\?|[;:!?])(?=${ESPACES}|»|$)`,
          "gu",
        ),
        `$1${ESPACE_FINE}$2`,
      )
      .replace(new RegExp(`«${ESPACES}*`, "gu"), `«${ESPACE_INSECABLE}`)
      .replace(new RegExp(`${ESPACES}*»`, "gu"), `${ESPACE_INSECABLE}»`)
  );
}

// Guillemets droits d'un texte anglais (F6) : “ en début de texte ou après un blanc, un
// tiret ou une ouverture, devant un signe ; ” après un signe, devant la fin, un blanc, une
// ponctuation ou une fermeture. Un guillemet ambigu (entre deux blancs, au milieu d'un
// mot : 5'11") reste droit plutôt que d'être tourné à contresens.
export function guillemetsAnglais(texte: string): string {
  return texte
    .replace(/(^|[\s([{\u2014\u2013-])"(?=[^\s"])/gu, `$1${GUILLEMET_OUVRANT_ANGLAIS}`)
    .replace(/(?<=[^\s"])"(?=$|[\s.,;:!?)\]}\u2014\u2013-])/gu, GUILLEMET_FERMANT_ANGLAIS);
}

// Compose un texte selon sa langue : à la française pour « fr » ; pour l'anglais,
// apostrophes et guillemets “ ” ; apostrophes seulement pour les autres langues
// (l'anglais n'a pas d'espace avant « ? »).
export function composerSelonLangue(texte: string, langue: string): string {
  if (langue === "fr") return typographier(texte);
  if (langue === "en") return guillemetsAnglais(apostrophes(texte));
  return apostrophes(texte);
}
