import { Logger } from '@nestjs/common';
import { arretDefinitif } from './arret-definitif.js';

describe('arretDefinitif', () => {
  const quitter = vi.fn<(code: number) => void>();

  beforeEach(() => {
    vi.useFakeTimers();
    quitter.mockReset();
    vi.spyOn(Logger.prototype, 'fatal').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('ferme le service, puis quitte avec le code 1', async () => {
    const close = vi.fn(async () => {
      expect(quitter).not.toHaveBeenCalled();
    });
    arretDefinitif({ close }, quitter)();
    await vi.advanceTimersByTimeAsync(0);
    expect(close).toHaveBeenCalledOnce();
    expect(quitter.mock.calls).toEqual([[1]]);
  });

  it('quitte après 5 s si la fermeture ne se termine pas', async () => {
    arretDefinitif({ close: () => new Promise(() => {}) }, quitter)();
    await vi.advanceTimersByTimeAsync(4999);
    expect(quitter).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(quitter.mock.calls).toEqual([[1]]);
  });
});
