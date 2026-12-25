import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import type { ConfigService } from '@nestjs/config';
import type { Configuration } from '../config.js';
import { ErreurDefinitive, PannePassagere } from '../traitement/erreurs.js';
import { REGLAGES_PAR_DEFAUT, Synthese } from './synthese.js';

// Pénuries et signaux : impossibles à provoquer de la même façon sur toutes les machines.
vi.mock('node:child_process', () => ({ spawn: vi.fn() }));

describe('Synthese, pannes de la machine', () => {
  const synthese = new Synthese(
    { get: () => 'fr' } as unknown as ConfigService<Configuration, true>,
    REGLAGES_PAR_DEFAUT,
  );

  /** Comme Node.js quand le lancement échoue : ni pid ni flux, puis « error ». */
  const lancementRate = (code: string) => {
    const enfant = new EventEmitter();
    process.nextTick(() =>
      enfant.emit('error', Object.assign(new Error(`spawn ${code}`), { code })),
    );
    return enfant;
  };

  const arrete = (code: number | null, signal: string | null) => {
    const enfant = Object.assign(new EventEmitter(), {
      pid: 1,
      stdin: new PassThrough(),
      stdout: new PassThrough(),
      stderr: new PassThrough(),
    });
    process.nextTick(() => enfant.emit('close', code, signal));
    return enfant;
  };

  const erreurDe = async (enfant: () => EventEmitter): Promise<unknown> => {
    vi.mocked(spawn).mockReset();
    vi.mocked(spawn).mockImplementationOnce(
      () => enfant() as unknown as ReturnType<typeof spawn>,
    );
    return synthese.synthetiser('Le train part.').catch((e: unknown) => e);
  };

  it.each(['EAGAIN', 'EMFILE', 'ENFILE', 'ENOMEM'])(
    'peut être reprise après %s au lancement',
    async (code) => {
      expect(await erreurDe(() => lancementRate(code))).toBeInstanceOf(
        PannePassagere,
      );
    },
  );

  it.each(['SIGKILL', 'SIGTERM'])(
    'peut être reprise si le programme reçoit %s',
    async (signal) => {
      expect(await erreurDe(() => arrete(null, signal))).toBeInstanceOf(
        PannePassagere,
      );
    },
  );

  it.each<[string, () => EventEmitter]>([
    ['programme absent', () => lancementRate('ENOENT')],
    ['programme interdit', () => lancementRate('EACCES')],
    ['code 1', () => arrete(1, null)],
    ['défaut du programme', () => arrete(null, 'SIGSEGV')],
  ])('reste définitive : %s', async (_, enfant) => {
    expect(await erreurDe(enfant)).toBeInstanceOf(ErreurDefinitive);
  });
});
