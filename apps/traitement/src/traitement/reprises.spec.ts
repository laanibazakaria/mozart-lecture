import { ErreurDefinitive, PannePassagere } from './erreurs.js';
import { avecReprises } from './reprises.js';

describe('avecReprises', () => {
  const attentes: number[] = [];
  const reprises: number[] = [];
  const options = (max: number) => ({
    reprises: max,
    attendre: (ms: number) => {
      attentes.push(ms);
      return Promise.resolve();
    },
    surReprise: (_panne: PannePassagere, _ms: number, n: number) => {
      reprises.push(n);
    },
  });

  beforeEach(() => {
    attentes.length = 0;
    reprises.length = 0;
  });

  it('n’attend pas quand le premier essai réussit', async () => {
    await expect(
      avecReprises(() => Promise.resolve('ok'), options(3)),
    ).resolves.toBe('ok');
    expect(attentes).toEqual([]);
  });

  it('réussit à la dernière reprise, après 1, 2 et 4 s', async () => {
    let essais = 0;
    const action = () => {
      essais += 1;
      return essais < 4
        ? Promise.reject(new PannePassagere('panne'))
        : Promise.resolve('ok');
    };
    await expect(avecReprises(action, options(3))).resolves.toBe('ok');
    expect(attentes).toEqual([1000, 2000, 4000]);
    expect(reprises).toEqual([1, 2, 3]);
  });

  it('abandonne après un essai et trois reprises, avec la dernière panne', async () => {
    let essais = 0;
    const action = () => {
      essais += 1;
      return Promise.reject(new PannePassagere(`panne ${essais}`));
    };
    await expect(avecReprises(action, options(3))).rejects.toThrow('panne 4');
    expect(essais).toBe(4);
    expect(attentes).toEqual([1000, 2000, 4000]);
  });

  it.each([new ErreurDefinitive('phrase', 'détail'), new TypeError('défaut')])(
    'ne reprend pas %s',
    async (erreur) => {
      const action = vi.fn(() => Promise.reject(erreur));
      await expect(avecReprises(action, options(3))).rejects.toBe(erreur);
      expect(action).toHaveBeenCalledOnce();
      expect(attentes).toEqual([]);
    },
  );
});
