import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { writeFileSync } from 'node:fs';
import { PassThrough } from 'node:stream';
import { text } from 'node:stream/consumers';
import type { ConfigService } from '@nestjs/config';
import { type Configuration, lireConfiguration } from '../config.js';
import { reglagesDe, Synthese } from './synthese.js';

vi.mock('node:child_process', () => ({ spawn: vi.fn() }));

const configDe = (env: Record<string, string>) => {
  const configuration = lireConfiguration(env);
  return {
    get: (nom: keyof Configuration) => configuration[nom],
  } as unknown as ConfigService<Configuration, true>;
};

describe('moteur de synthèse vocale', () => {
  it('est espeak-ng par défaut, piper sur demande, avec un délai plus long', () => {
    expect(reglagesDe(configDe({}))).toEqual({
      commande: ['espeak-ng'],
      delaiMs: 60_000,
    });
    expect(reglagesDe(configDe({ MOTEUR_AUDIO: 'piper' }))).toEqual({
      commande: ['/opt/piper/bin/piper'],
      delaiMs: 180_000,
    });
  });

  it('lance piper avec sa voix, le texte en entrée et la télémétrie coupée', async () => {
    let recu: Promise<string> | undefined;
    vi.mocked(spawn).mockImplementationOnce(((_: string, args: string[]) => {
      const stdin = new PassThrough();
      const enfant = Object.assign(new EventEmitter(), {
        pid: 1,
        stdin,
        stdout: new PassThrough(),
        stderr: new PassThrough(),
      });
      recu = text(stdin).then((lu) => {
        writeFileSync(args.at(-1) ?? '', 'RIFF0000WAVE');
        enfant.emit('close', 0, null);
        return lu;
      });
      return enfant;
    }) as unknown as typeof spawn);

    const config = configDe({ MOTEUR_AUDIO: 'piper' });
    const wav = await new Synthese(config, reglagesDe(config)).synthetiser(
      'Un été.\n\nFin',
    );

    expect(Buffer.from(wav).toString()).toBe('RIFF0000WAVE');
    expect(await recu).toBe('Un été.\n\nFin\n');
    const [programme, args, options] = vi.mocked(spawn).mock.calls[0];
    expect(programme).toBe('/opt/piper/bin/piper');
    expect(args).toEqual([
      '--model',
      '/opt/piper/voix/fr_FR-siwis-medium.onnx',
      '--length-scale',
      '1.15',
      '--sentence-silence',
      '0.4',
      '--output-file',
      expect.stringContaining('mozart-audio-'),
    ]);
    expect(options.env).toMatchObject({ ORT_DISABLE_TELEMETRY: '1' });
    expect(options.shell).toBe(false);
  });
});
