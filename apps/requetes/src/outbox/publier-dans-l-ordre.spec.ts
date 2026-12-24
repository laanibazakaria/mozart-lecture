import type { MessageAPublier } from '../requetes/depot-requetes.js';
import { publierDansLOrdre } from './publier-dans-l-ordre.js';

const message = (id: string): MessageAPublier => ({
  id,
  topic: 'mozart.requetes.soumises',
  cle: `requete-${id}`,
  valeur: '{}',
  xRequestId: 'r',
});

describe('publierDansLOrdre', () => {
  it('publie tous les messages, dans l’ordre', async () => {
    const envoyes: string[] = [];
    const publies = await publierDansLOrdre(
      ['a', 'b', 'c'].map(message),
      async (m) => {
        envoyes.push(m.id);
      },
      vi.fn(),
    );
    expect(envoyes).toEqual(['a', 'b', 'c']);
    expect(publies).toEqual(['a', 'b', 'c']);
  });

  it('s’arrête au premier échec : aucun message ne passe devant', async () => {
    const surEchec = vi.fn();
    const envoyer = vi.fn(async (m: MessageAPublier) => {
      if (m.id === 'b') throw new Error('Kafka injoignable');
    });
    const publies = await publierDansLOrdre(
      ['a', 'b', 'c'].map(message),
      envoyer,
      surEchec,
    );
    expect(publies).toEqual(['a']);
    expect(envoyer).toHaveBeenCalledTimes(2);
    expect(surEchec).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'b' }),
      expect.any(Error),
    );
  });

  it('ne publie rien si Kafka ne répond pas du tout', async () => {
    const publies = await publierDansLOrdre(
      ['a', 'b'].map(message),
      () => Promise.reject(new Error('panne')),
      vi.fn(),
    );
    expect(publies).toEqual([]);
  });
});
