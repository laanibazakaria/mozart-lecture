import { texteAudio } from './texte-audio.js';

describe('texteAudio', () => {
  const TEXTE =
    '  « Où vas-tu ? » L’été, Zoé\u0301 lit 👨‍👩‍👧 des œuvres.\n\nAujourd’hui, le contrôleur salue\u00a0! ';

  it('respecte ses promesses pour toutes les limites possibles', () => {
    const texte = TEXTE.trim();
    const mots = new Set(texte.split(/\s+/));
    const premier = texte.split(/\s/, 1)[0].length;
    for (let max = premier; max <= texte.length + 1; max += 1) {
      const lu = texteAudio(TEXTE, max);
      expect(lu.length).toBeLessThanOrEqual(max);
      expect(lu).not.toBe('');
      expect(texte.startsWith(lu)).toBe(true);
      // Des mots entiers seulement, donc aussi des caractères entiers.
      expect(lu.split(/\s+/).filter((mot) => !mots.has(mot))).toEqual([]);
      expect(lu.isWellFormed()).toBe(true);
      // Le mot suivant ne tenait pas : rien n'est perdu.
      const suivant = /^\s+\S+/.exec(texte.slice(lu.length))?.[0] ?? '';
      if (suivant !== '') {
        expect(lu.length + suivant.length).toBeGreaterThan(max);
      }
    }
    expect(texteAudio(TEXTE, texte.length)).toBe(texte);
  });

  it('est vide pour un chapitre sans texte', () => {
    expect(texteAudio(' \n ', 1500)).toBe('');
  });
});
