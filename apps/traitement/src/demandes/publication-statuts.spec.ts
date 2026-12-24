import type { ClientKafkaProxy } from '@nestjs/microservices';
import { NEVER, of, throwError } from 'rxjs';
import { avecIdRequete } from '../commun/contexte-requete.js';
import { PublicationStatuts } from './publication-statuts.js';

const REQUETE = 'c1d6a6e2-0b0e-4c4b-8a3e-7d8f0f5a2b11';
const RESULTAT = '675a1f0c9b3e4a2d1c0b9a87';
const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

interface Envoi {
  key: string;
  value: string;
  headers: Record<string, string>;
}

describe('PublicationStatuts', () => {
  const emit = vi.fn<(topic: string, envoi: Envoi) => unknown>();
  const close = vi.fn(() => Promise.resolve());
  const statuts = new PublicationStatuts(
    { emit, close } as unknown as ClientKafkaProxy,
    50,
  );
  const enveloppe = (n = 0) =>
    JSON.parse(emit.mock.calls[n][1].value) as Record<string, unknown>;

  beforeEach(() => {
    emit.mockReset().mockReturnValue(of(undefined));
  });

  it('publie l’enveloppe du contrat, avec sa clé et son en-tête', async () => {
    await avecIdRequete(['suivi-1'], () => statuts.enCours(REQUETE));
    const [topic, envoi] = emit.mock.calls[0];
    expect(topic).toBe('mozart.requetes.statuts');
    expect(envoi.key).toBe(REQUETE);
    expect(envoi.headers).toEqual({ 'x-request-id': 'suivi-1' });
    expect(enveloppe()).toEqual({
      id: expect.stringMatching(UUID_V4),
      type: 'requete.statut',
      version: 1,
      source: 'traitement',
      time: expect.stringMatching(/^\d{4}-\d\d-\d\dT[\d:.]+Z$/),
      correlationId: 'suivi-1',
      data: {
        requeteId: REQUETE,
        statut: 'en_cours',
        resultatId: null,
        mediaId: null,
        erreur: null,
      },
    });
  });

  it('publie termine et echec, avec tous les champs du contrat', async () => {
    await statuts.final(REQUETE, {
      statut: 'termine',
      resultatId: RESULTAT,
      mediaId: RESULTAT,
    });
    await statuts.final(REQUETE, { statut: 'echec', erreur: 'Phrase.' });
    expect(enveloppe(0).data).toEqual({
      requeteId: REQUETE,
      statut: 'termine',
      resultatId: RESULTAT,
      mediaId: RESULTAT,
      erreur: null,
    });
    expect(enveloppe(1).data).toEqual({
      requeteId: REQUETE,
      statut: 'echec',
      resultatId: null,
      mediaId: null,
      erreur: 'Phrase.',
    });
    // Un identifiant neuf par événement.
    expect(enveloppe(0).id).not.toBe(enveloppe(1).id);
  });

  it('échoue si Kafka refuse le message', async () => {
    emit.mockReturnValue(throwError(() => new Error('refus')));
    await expect(statuts.enCours(REQUETE)).rejects.toThrow('refus');
  });

  it('échoue si Kafka ne confirme pas à temps', async () => {
    emit.mockReturnValue(NEVER);
    await expect(statuts.enCours(REQUETE)).rejects.toThrow(
      'statut en_cours non confirmé par Kafka en 50 ms',
    );
  });

  it('ferme son producteur à l’arrêt du service', async () => {
    await statuts.onApplicationShutdown();
    expect(close).toHaveBeenCalledOnce();
  });
});
