import type { ClientKafkaProxy } from '@nestjs/microservices';
import type { Request, Response } from 'express';
import { NEVER, of } from 'rxjs';
import { suivreRequete } from '../commun/contexte-requete.js';
import { TOPIC_CONTENU_IMPORTE, type Enveloppe } from '../contrats/contenu.js';
import { PublicationService } from './publication.service.js';

const LIVRE = '0c5f4a3e-2b1d-4c6e-9f8a-7b6c5d4e3f2a';
const IMPORT = { livreId: LIVRE, nbChapitres: 3, nbMots: 127 };

interface Message {
  key: string;
  value: string;
  headers: Record<string, string>;
}

/** Faux client Kafka : garde les arguments de emit. */
function fauxKafka(
  reponse: () => ReturnType<ClientKafkaProxy['emit']> = () => of(undefined),
) {
  const envois: { topic: string; message: Message }[] = [];
  const client = {
    emit: (topic: string, message: Message) => {
      envois.push({ topic, message });
      return reponse();
    },
    close: () => Promise.resolve(),
  };
  return { envois, client: client as unknown as ClientKafkaProxy };
}

/** Exécute fn comme pendant une requête HTTP portant ce x-request-id. */
function pendantRequete<T>(id: string, fn: () => Promise<T>): Promise<T> {
  const requete = {
    get: () => id,
    method: 'PUT',
    originalUrl: '/x',
  } as unknown as Request;
  const reponse = {
    setHeader: () => undefined,
    once: () => undefined,
  } as unknown as Response;
  return new Promise<T>((resultat, echec) => {
    suivreRequete(requete, reponse, () => {
      fn().then(resultat, echec);
    });
  });
}

describe('PublicationService', () => {
  it('publie contenu.importe : clé livreId, en-tête x-request-id, enveloppe du contrat', async () => {
    const { envois, client } = fauxKafka();
    await pendantRequete('req-42', () =>
      new PublicationService(client).publierContenuImporte(IMPORT),
    );

    expect(envois).toHaveLength(1);
    const [{ topic, message }] = envois;
    expect(topic).toBe(TOPIC_CONTENU_IMPORTE);
    expect(message.key).toBe(LIVRE);
    expect(message.headers).toEqual({ 'x-request-id': 'req-42' });
    const enveloppe = JSON.parse(message.value) as Enveloppe<typeof IMPORT>;
    expect(enveloppe).toEqual({
      id: expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
      type: 'contenu.importe',
      version: 1,
      source: 'contenu',
      time: expect.any(String) as string,
      correlationId: 'req-42',
      data: IMPORT,
    });
    expect(new Date(enveloppe.time).toISOString()).toBe(enveloppe.time);
  });

  it('hors requête HTTP : un correlationId neuf, repris dans l’en-tête', async () => {
    const { envois, client } = fauxKafka();
    await new PublicationService(client).publierContenuImporte(IMPORT);
    const [{ message }] = envois;
    const enveloppe = JSON.parse(message.value) as Enveloppe<typeof IMPORT>;
    expect(enveloppe.correlationId).toMatch(/^[0-9a-f-]{36}$/);
    expect(message.headers['x-request-id']).toBe(enveloppe.correlationId);
  });

  it('transmet l’échec du broker', async () => {
    const { client } = fauxKafka(() => {
      throw new Error('broker injoignable');
    });
    await expect(
      new PublicationService(client).publierContenuImporte(IMPORT),
    ).rejects.toThrow('broker injoignable');
  });

  it('abandonne après 5 s sans réponse du broker', async () => {
    vi.useFakeTimers();
    try {
      const { client } = fauxKafka(() => NEVER);
      const envoi = new PublicationService(client).publierContenuImporte(
        IMPORT,
      );
      const attendu = expect(envoi).rejects.toThrow();
      await vi.advanceTimersByTimeAsync(5000);
      await attendu;
    } finally {
      vi.useRealTimers();
    }
  });
});
