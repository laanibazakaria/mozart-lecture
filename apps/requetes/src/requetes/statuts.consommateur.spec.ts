import { Logger } from '@nestjs/common';
import {
  KafkaRetriableException,
  type KafkaContext,
} from '@nestjs/microservices';
import { idRequeteCourante } from '../commun/contexte-requete.js';
import type { IssueStatut } from './depot-requetes.js';
import type { RequetesService } from './requetes.service.js';
import { StatutsConsommateur } from './statuts.consommateur.js';

const ID = '6f1c2b9e-4a8d-4f61-9a55-2f4f1d3c8e10';
/** Ce que lève le pilote pg quand PostgreSQL ne répond pas : une panne passagère. */
const panneBase = () =>
  Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:5432'), {
    code: 'ECONNREFUSED',
  });
const MESSAGE = {
  id: ID,
  type: 'requete.statut',
  version: 1,
  correlationId: 'correlation-1',
  data: {
    requeteId: 'c1d6a6e2-0b0e-4c4b-8a3e-7d8f0f5a2b11',
    statut: 'termine',
    resultatId: '675a1f0c9b3e4a2d1c0b9a87',
    mediaId: null,
    erreur: null,
  },
};

describe('StatutsConsommateur', () => {
  const appliquerStatut = vi.fn<() => Promise<IssueStatut>>();
  const commitOffsets = vi.fn<(offsets: unknown[]) => Promise<void>>();
  const signeDeVie = vi.fn<() => Promise<void>>();
  let lignes: { niveau: string; texte: string; id: string | undefined }[];
  let entetes: Record<string, unknown>;

  const consommateur = new StatutsConsommateur({
    appliquerStatut,
  } as unknown as RequetesService);

  const recevoir = (message: unknown = MESSAGE) =>
    consommateur.statutRecu(message, {
      // Au-delà de 2^53 : un nombre JavaScript perdrait l'unité ajoutée.
      getMessage: () => ({ headers: entetes, offset: '9007199254740993' }),
      getTopic: () => 'mozart.requetes.statuts',
      getPartition: () => 2,
      getConsumer: () => ({ commitOffsets }),
      getHeartbeat: () => signeDeVie,
    } as unknown as KafkaContext);

  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetAllMocks();
    appliquerStatut.mockResolvedValue('applique');
    entetes = { 'x-request-id': 'entete-1' };
    lignes = [];
    for (const niveau of ['log', 'warn', 'error'] as const) {
      vi.spyOn(Logger.prototype, niveau).mockImplementation(
        (texte: unknown) => {
          lignes.push({
            niveau,
            texte: String(texte),
            id: idRequeteCourante(),
          });
        },
      );
    }
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const VALIDE = [
    {
      topic: 'mozart.requetes.statuts',
      partition: 2,
      offset: '9007199254740994',
    },
  ];

  it('applique l’événement, puis valide l’offset suivant', async () => {
    commitOffsets.mockImplementation(async () => {
      expect(appliquerStatut).toHaveBeenCalledOnce();
    });
    await recevoir();
    expect(appliquerStatut).toHaveBeenCalledWith({
      id: ID,
      requeteId: MESSAGE.data.requeteId,
      statut: 'termine',
      resultatId: MESSAGE.data.resultatId,
      erreur: null,
    });
    expect(commitOffsets.mock.calls).toEqual([[VALIDE]]);
  });

  it.each(['inconnu', 'ignore'] as const)(
    'valide l’offset d’un statut %s, avec une ligne de journal',
    async (issue) => {
      appliquerStatut.mockResolvedValue(issue);
      await recevoir();
      expect(commitOffsets).toHaveBeenCalledOnce();
      expect(lignes).toHaveLength(1);
    },
  );

  it.each([['texte'], [null], [{ ...MESSAGE, version: 2 }]])(
    'journalise et passe un message invalide (%#)',
    async (message) => {
      await recevoir(message);
      expect(appliquerStatut).not.toHaveBeenCalled();
      expect(commitOffsets.mock.calls).toEqual([[VALIDE]]);
      expect(lignes.map((l) => l.niveau)).toEqual(['warn']);
    },
  );

  it('réessaie après 1, 2 puis 4 s, avec un signe de vie à chaque essai', async () => {
    appliquerStatut
      .mockRejectedValueOnce(panneBase())
      .mockRejectedValueOnce(panneBase())
      .mockRejectedValueOnce(panneBase());
    const fin = recevoir();
    await vi.advanceTimersByTimeAsync(6999);
    expect(appliquerStatut).toHaveBeenCalledTimes(3);
    expect(commitOffsets).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await fin;
    expect(appliquerStatut).toHaveBeenCalledTimes(4);
    expect(signeDeVie).toHaveBeenCalledTimes(4);
    expect(commitOffsets).toHaveBeenCalledOnce();
  });

  it('rend le message à KafkaJS si la panne dure, sans valider l’offset', async () => {
    appliquerStatut.mockRejectedValue(panneBase());
    const fin = expect(recevoir()).rejects.toBeInstanceOf(
      KafkaRetriableException,
    );
    await vi.advanceTimersByTimeAsync(7000);
    await fin;
    expect(commitOffsets).not.toHaveBeenCalled();
  });

  it('passe un statut que la base refuse pour de bon, sans nouvel essai', async () => {
    // Le caractère nul, si la validation le laissait passer : 22021 de PostgreSQL.
    appliquerStatut.mockRejectedValue(
      Object.assign(
        new Error('invalid byte sequence for encoding "UTF8": 0x00'),
        {
          code: '22021',
        },
      ),
    );
    await recevoir();
    expect(appliquerStatut).toHaveBeenCalledOnce();
    expect(signeDeVie).toHaveBeenCalledOnce();
    expect(commitOffsets.mock.calls).toEqual([[VALIDE]]);
    expect(lignes.map((l) => l.niveau)).toEqual(['error']);
    expect(lignes[0].texte).toContain('erreur définitive');
    expect(lignes[0].texte).not.toContain('Base indisponible');
  });

  it('n’attend pas plus de 5 s une base figée', async () => {
    appliquerStatut.mockReturnValue(new Promise(() => {}));
    const fin = expect(recevoir()).rejects.toThrow('pas de réponse en 5000 ms');
    await vi.advanceTimersByTimeAsync(4 * 5000 + 7000);
    await fin;
    expect(commitOffsets).not.toHaveBeenCalled();
  });

  it('garde le type d’une exclusion du groupe, pour que KafkaJS le rejoigne', async () => {
    const cause = Object.assign(new Error('exclu'), {
      type: 'UNKNOWN_MEMBER_ID',
      retriable: false,
    });
    commitOffsets.mockRejectedValue(new Error('exclu', { cause }));
    const erreur: unknown = await recevoir().catch((e: unknown) => e);
    expect(erreur).toBeInstanceOf(KafkaRetriableException);
    expect(erreur).toMatchObject({ type: 'UNKNOWN_MEMBER_ID' });
    expect(erreur).not.toHaveProperty('retriable');
  });

  it.each<[string, Record<string, unknown>, unknown, unknown]>([
    ['l’en-tête', { 'x-request-id': 'entete-1' }, MESSAGE, 'entete-1'],
    ['correlationId, sans en-tête', {}, MESSAGE, 'correlation-1'],
    [
      'correlationId, avec un en-tête invalide',
      { 'x-request-id': 'a b' },
      MESSAGE,
      'correlation-1',
    ],
    [
      'un nouvel identifiant, sinon',
      {},
      'illisible',
      expect.stringMatching(/^[\da-f-]{36}$/),
    ],
  ])('journalise avec %s', async (_, recus, message, attendu) => {
    entetes = recus;
    await recevoir(message);
    expect(lignes.map((l) => l.id)).toEqual([attendu]);
  });
});
