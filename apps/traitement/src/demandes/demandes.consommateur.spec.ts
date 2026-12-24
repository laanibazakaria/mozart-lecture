import { Logger } from '@nestjs/common';
import {
  KafkaRetriableException,
  type KafkaContext,
} from '@nestjs/microservices';
import { idRequeteCourante } from '../commun/contexte-requete.js';
import { MESSAGES } from '../traitement/erreurs.js';
import type {
  Issue,
  TraitementService,
} from '../traitement/traitement.service.js';
import { DemandesConsommateur } from './demandes.consommateur.js';
import type { PublicationStatuts } from './publication-statuts.js';

const REQUETE = 'c1d6a6e2-0b0e-4c4b-8a3e-7d8f0f5a2b11';
const LIVRE = '6f1c2b9e-4a8d-4f61-9a55-2f4f1d3c8e10';
const MESSAGE = {
  id: LIVRE,
  type: 'requete.soumise',
  version: 1,
  correlationId: 'correlation-1',
  data: { requeteId: REQUETE, livreId: LIVRE, chapitre: 2, type: 'RESUME' },
};
const TERMINE: Issue = {
  statut: 'termine',
  resultatId: '675a1f0c9b3e4a2d1c0b9a87',
  mediaId: null,
};

describe('DemandesConsommateur', () => {
  /** Tout ce qui se passe, dans l'ordre. */
  let suite: string[];
  let entetes: Record<string, unknown>;
  let issue: Issue;
  let dureeMs: number;
  let pannes: Partial<Record<'en_cours' | 'final' | 'offset', Error>>;
  const commitOffsets = vi.fn<(offsets: unknown[]) => Promise<void>>();
  const signeDeVie = vi.fn<() => Promise<void>>();
  const journal: string[] = [];

  const noter = (etape: string, panne?: Error) => {
    suite.push(`${etape} [${idRequeteCourante()}]`);
    return panne ? Promise.reject(panne) : Promise.resolve();
  };

  const consommateur = new DemandesConsommateur(
    {
      traiter: async () => {
        await noter('traiter');
        await new Promise((fin) => {
          setTimeout(fin, dureeMs);
        });
        return issue;
      },
    } as unknown as TraitementService,
    {
      enCours: () => noter('en_cours', pannes.en_cours),
      final: (_id: string, i: Issue) =>
        noter(i.statut === 'echec' ? i.erreur : i.statut, pannes.final),
    } as unknown as PublicationStatuts,
  );

  const recevoir = async (message: unknown = MESSAGE) => {
    const fin = consommateur.demandeRecue(message, {
      // Au-delà de 2^53 : un nombre JavaScript perdrait l'unité ajoutée.
      getMessage: () => ({ headers: entetes, offset: '9007199254740993' }),
      getTopic: () => 'mozart.requetes.soumises',
      getPartition: () => 4,
      getConsumer: () => ({ commitOffsets }),
      getHeartbeat: () => signeDeVie,
    } as unknown as KafkaContext);
    fin.catch(() => undefined);
    await vi.advanceTimersByTimeAsync(dureeMs);
    return fin;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    suite = [];
    pannes = {};
    dureeMs = 10;
    issue = TERMINE;
    journal.length = 0;
    entetes = { 'x-request-id': 'e-1' };
    signeDeVie.mockReset().mockResolvedValue();
    commitOffsets
      .mockReset()
      .mockImplementation(() => noter('offset', pannes.offset));
    for (const niveau of ['log', 'warn', 'error'] as const) {
      vi.spyOn(Logger.prototype, niveau).mockImplementation((m: unknown) => {
        journal.push(`${niveau} ${String(m)}`);
      });
    }
  });

  afterEach(() => {
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('publie en_cours, traite, publie le statut final, puis valide l’offset suivant', async () => {
    await recevoir();
    expect(suite).toEqual([
      'en_cours [e-1]',
      'traiter [e-1]',
      'termine [e-1]',
      'offset [e-1]',
    ]);
    expect(commitOffsets.mock.calls).toEqual([
      [
        [
          {
            topic: 'mozart.requetes.soumises',
            partition: 4,
            offset: '9007199254740994',
          },
        ],
      ],
    ]);
  });

  it('valide aussi l’offset d’un échec', async () => {
    issue = { statut: 'echec', erreur: 'Phrase.' };
    await recevoir();
    expect(suite.slice(2)).toEqual(['Phrase. [e-1]', 'offset [e-1]']);
  });

  it('prend le correlationId si l’en-tête manque ou n’est pas valide', async () => {
    entetes = { 'x-request-id': 'pas valide' };
    await recevoir();
    expect(suite[0]).toBe('en_cours [correlation-1]');
  });

  it.each(['illisible', null, { ...MESSAGE, type: 'autre' }])(
    'ignore un message sans demande connue, et valide l’offset (%#)',
    async (message) => {
      await recevoir(message);
      expect(suite).toHaveLength(1);
      expect(suite[0]).toMatch(/^offset/);
      expect(journal).toEqual([
        expect.stringMatching(
          /^warn Message refusé \(partition 4, offset 9007199254740993\)/,
        ),
      ]);
    },
  );

  it('met en échec une demande invalide mais connue', async () => {
    await recevoir({ ...MESSAGE, version: 2 });
    expect(suite).toEqual([
      `${MESSAGES.demandeIllisible} [e-1]`,
      'offset [e-1]',
    ]);
  });

  it.each(['en_cours', 'final'] as const)(
    'ne valide pas l’offset si Kafka refuse le statut %s',
    async (etape) => {
      pannes[etape] = new Error('Kafka absent');
      await expect(recevoir()).rejects.toBeInstanceOf(KafkaRetriableException);
      expect(commitOffsets).not.toHaveBeenCalled();
      expect(journal.at(-1)).toContain('Message à relire (partition 4');
    },
  );

  it.each([
    [Object.assign(new Error('exclu'), { type: 'UNKNOWN_MEMBER_ID' })],
    [
      new Error('essais épuisés', {
        cause: Object.assign(new Error('exclu'), { type: 'UNKNOWN_MEMBER_ID' }),
      }),
    ],
  ])(
    'dit à KafkaJS de rejoindre le groupe s’il en est exclu (%#)',
    async (e) => {
      pannes.offset = e;
      const erreur: unknown = await recevoir().catch((lue: unknown) => lue);
      expect(erreur).toBeInstanceOf(KafkaRetriableException);
      expect(erreur).toHaveProperty('type', 'UNKNOWN_MEMBER_ID');
    },
  );

  it('donne un signe de vie toutes les 3 s pendant un long traitement', async () => {
    dureeMs = 45_000;
    await recevoir();
    // Un au début, puis 14 ou 15 selon l'ordre des minuteurs à 45 s.
    expect(signeDeVie.mock.calls.length).toBeGreaterThanOrEqual(15);
    expect(suite.at(-1)).toMatch(/^offset/);
  });

  it('finit la demande si un signe de vie est refusé, avec une seule ligne', async () => {
    dureeMs = 20_000;
    signeDeVie.mockRejectedValue(new Error('rebalance'));
    await recevoir();
    expect(suite.at(-1)).toMatch(/^offset/);
    expect(journal.filter((l) => l.includes('Signe de vie'))).toHaveLength(1);
  });
});
