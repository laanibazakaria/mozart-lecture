import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { ClientKafkaProxy } from '@nestjs/microservices';
import { NEVER, of, throwError, type Observable } from 'rxjs';
import type {
  DepotRequetes,
  MessageAPublier,
} from '../requetes/depot-requetes.js';
import { RelaisOutbox } from './relais-outbox.service.js';

const message = (n: number): MessageAPublier => ({
  id: `message-${n}`,
  topic: 'mozart.requetes.soumises',
  cle: `requete-${n}`,
  valeur: `{"n":${n}}`,
  xRequestId: `correlation-${n}`,
});

/** L'outbox : publierEnAttente marque publiés les seuls messages que le relais rend. */
class OutboxEnMemoire {
  enAttente: MessageAPublier[] = [];
  readonly publies: string[] = [];
  panne: Error | undefined;

  async publierEnAttente(
    limite: number,
    publier: (m: MessageAPublier[]) => Promise<string[]>,
  ): Promise<number> {
    if (this.panne) throw this.panne;
    const lot = this.enAttente.slice(0, limite);
    const partis = await publier(lot);
    this.publies.push(...partis);
    this.enAttente = this.enAttente.filter((m) => !partis.includes(m.id));
    return partis.length;
  }
}

describe('RelaisOutbox', () => {
  let outbox: OutboxEnMemoire;
  let envois: { topic: string; corps: unknown }[];
  let reponse: (n: number) => Observable<unknown>;
  let relais: RelaisOutbox;
  let lignes: { niveau: string; texte: string }[];

  beforeEach(() => {
    outbox = new OutboxEnMemoire();
    envois = [];
    reponse = () => of(undefined);
    const kafka = {
      emit: (topic: string, corps: { key: string }) => {
        envois.push({ topic, corps });
        return reponse(Number(corps.key.split('-')[1]));
      },
      close: vi.fn(async () => {}),
    } as unknown as ClientKafkaProxy;
    const config = { get: () => 1000 } as unknown as ConfigService;
    relais = new RelaisOutbox(
      outbox as unknown as DepotRequetes,
      kafka,
      config as never,
    );
    lignes = [];
    for (const niveau of ['log', 'warn'] as const) {
      vi.spyOn(Logger.prototype, niveau).mockImplementation((t: unknown) => {
        lignes.push({ niveau, texte: String(t) });
      });
    }
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('publie chaque message avec sa clé, sa valeur et son en-tête x-request-id', async () => {
    outbox.enAttente = [message(1), message(2)];
    await relais.publier();
    expect(envois).toEqual(
      [1, 2].map((n) => ({
        topic: 'mozart.requetes.soumises',
        corps: {
          key: `requete-${n}`,
          value: `{"n":${n}}`,
          headers: { 'x-request-id': `correlation-${n}` },
        },
      })),
    );
    expect(outbox.publies).toEqual(['message-1', 'message-2']);
    expect(outbox.enAttente).toEqual([]);
  });

  it('ne marque publiés que les messages partis, jusqu’au premier échec', async () => {
    outbox.enAttente = [message(1), message(2), message(3)];
    reponse = (n) =>
      n === 2
        ? throwError(() => new Error('Kafka injoignable'))
        : of(undefined);
    await relais.publier();
    expect(envois).toHaveLength(2);
    expect(outbox.publies).toEqual(['message-1']);
    expect(outbox.enAttente.map((m) => m.id)).toEqual([
      'message-2',
      'message-3',
    ]);
    expect(lignes.filter((l) => l.niveau === 'warn')).toHaveLength(1);
    expect(lignes.find((l) => l.niveau === 'warn')?.texte).toContain(
      'message-2 non publié : Kafka injoignable',
    );
  });

  it('laisse en attente un envoi sans réponse après 5 s', async () => {
    vi.useFakeTimers();
    outbox.enAttente = [message(1)];
    reponse = () => NEVER;
    const passage = relais.publier();
    await vi.advanceTimersByTimeAsync(5000);
    await passage;
    expect(outbox.publies).toEqual([]);
    expect(outbox.enAttente).toHaveLength(1);
  });

  it('reprend au passage suivant, et dit une seule fois la panne puis le retour', async () => {
    outbox.enAttente = [message(1)];
    reponse = () => throwError(() => new Error('panne'));
    await relais.publier();
    await relais.publier();
    reponse = () => of(undefined);
    await relais.publier();
    expect(outbox.publies).toEqual(['message-1']);
    expect(lignes.map((l) => l.niveau)).toEqual(['warn', 'log', 'log']);
    expect(lignes.at(-1)?.texte).toBe("Relais de l'outbox rétabli");
  });

  it('survit à une base injoignable : rien n’est envoyé', async () => {
    outbox.enAttente = [message(1)];
    outbox.panne = new Error('connect ECONNREFUSED');
    await relais.publier();
    expect(envois).toEqual([]);
    expect(lignes[0].texte).toContain('base indisponible');
  });
});
