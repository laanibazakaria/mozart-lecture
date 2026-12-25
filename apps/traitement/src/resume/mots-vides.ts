/**
 * Mots vides : très fréquents, ils ne disent rien du sujet. Français et anglais ensemble, car
 * la demande reçue ne donne pas la langue du livre. Sans apostrophe : « l'enfant » donne
 * « l » et « enfant ». Les mots d'une lettre sont toujours vides.
 */
const FRANCAIS = `
  ai aie aient ainsi alors as au aucun aucune aujourd auquel aura aurait auraient aussi autre
  autres aux avaient avais avait avant avec avez avoir avons ayant beaucoup bien car ce ceci
  cela celle celles celui cependant ces cet cette ceux chaque chez comme comment contre dans de
  deja déjà depuis des donc dont du elle elles en encore entre es est et étaient étais était
  étant été être eu eut eux fait faire fais font fut furent hui ici il ils jamais je jusqu
  jusque la là laquelle le lequel les lesquelles lesquels leur leurs lorsque lorsqu lui ma mais
  me même mêmes mes moi moins mon ne ni non nos notre nous on ont or ou où par parce parmi pas
  pendant peu peut peuvent plus plusieurs pour pourquoi puis puisque qu quand que quel quelle
  quelles quelque quelques quels qui quoi rien sa sans se sera serait seraient ses si sien soi
  soit sommes son sont sous suis sur ta tandis tant te tel telle telles tels tes toi ton toujours
  tous tout toute toutes très trop tu un une vers voici voilà vos votre vous y
`;
const ANGLAIS = `
  about above after again all also am an and any are as at be because been before being but by
  can could did do does down each even ever every few for from had has have he her here hers him
  his how if in into is it its just let like may me might more most much must my never no nor
  not now of off on once one only or other our ours out over own said shall she should so some
  still such than that the their theirs them then there these they this those though through to
  too under until up upon us very was we well were what when where which while who whom whose
  why will with would yet you your yours don didn doesn isn wasn couldn wouldn ll re ve
`;

const MOTS_VIDES = new Set(
  `${FRANCAIS} ${ANGLAIS}`.split(/\s+/).filter(Boolean),
);

const MOT = /\p{L}[\p{L}\p{M}]*/gu;

/** Les mots utiles d'une phrase, en minuscules, répétitions comprises. */
export const motsUtiles = (phrase: string): string[] =>
  (phrase.normalize('NFC').toLowerCase().match(MOT) ?? []).filter(
    (mot) => mot.length > 1 && !MOTS_VIDES.has(mot),
  );
