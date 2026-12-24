/** Ce qu'un en-tête Range demande, pour un fichier de taille donnée (RFC 9110, 14.1). */
export type Plage =
  | { genre: 'entier' }
  | { genre: 'partiel'; debut: number; fin: number }
  | { genre: 'impossible' };

const UNE_PLAGE = /^bytes=(\d*)-(\d*)$/;

/**
 * - pas d'en-tête, unité inconnue, syntaxe invalide ou plusieurs plages : le fichier
 *   entier (200), comme le permet la RFC, qui demande d'ignorer un Range illisible ;
 * - « a-b », « a- » ou « -n » (les n derniers octets) : 206, fin ramenée au dernier
 *   octet ;
 * - début au-delà du fichier, ou « -0 » : 416.
 */
export function analyserPlage(
  entete: string | undefined,
  taille: number,
): Plage {
  const m = UNE_PLAGE.exec(entete?.trim() ?? '');
  if (!m) return { genre: 'entier' };
  const [, a, b] = m;
  if (a === '' && b === '') return { genre: 'entier' };

  if (a === '') {
    const n = Number(b);
    if (n === 0 || taille === 0) return { genre: 'impossible' };
    return {
      genre: 'partiel',
      debut: Math.max(0, taille - n),
      fin: taille - 1,
    };
  }

  const debut = Number(a);
  if (b !== '' && Number(b) < debut) return { genre: 'entier' }; // invalide : ignorée
  if (debut >= taille) return { genre: 'impossible' };
  const fin = b === '' ? taille - 1 : Math.min(Number(b), taille - 1);
  return { genre: 'partiel', debut, fin };
}
