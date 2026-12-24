import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configurerApplication } from '../src/application.js';
import type { Enveloppe, RequeteSoumise } from '../src/contrats/requete.js';
import { enveloppeSoumise } from '../src/requetes/enveloppe.js';
import {
  CleDejaEmployee,
  DepotRequetes,
  LIMITE_LISTE,
  type NouvelleRequete,
} from '../src/requetes/depot-requetes.js';
import { Requete } from '../src/requetes/requete.entity.js';
import { RequetesModule } from '../src/requetes/requetes.module.js';

const REQUETES = '/api/v1/requetes';
const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const CORPS = {
  livreId: '8f48ec6c-4a02-4a3f-bbcf-014de22d8b4f',
  chapitre: 2,
  type: 'RESUME',
};

/**
 * Tables requetes et outbox en mémoire, avec la même règle d'unicité que l'index
 * ux_requetes_cle. Le SQL lui-même se vérifie contre PostgreSQL.
 */
class DepotEnMemoire {
  readonly requetes: Requete[] = [];
  readonly outbox: Enveloppe<RequeteSoumise>[] = [];
  /** Simule un envoi concurrent qui a pris la clé juste avant l'INSERT. */
  courseSurLaCle: NouvelleRequete | undefined;
  private horloge = Date.parse('2026-12-24T10:00:00.000Z');

  async trouverParCle(utilisateurId: string, cle: string) {
    return (
      this.requetes.find(
        (r) => r.utilisateurId === utilisateurId && r.cleIdempotence === cle,
      ) ?? null
    );
  }

  async creer(n: NouvelleRequete): Promise<Requete> {
    if (this.courseSurLaCle) {
      this.inserer(this.courseSurLaCle);
      this.courseSurLaCle = undefined;
    }
    if (
      n.cleIdempotence !== null &&
      (await this.trouverParCle(n.utilisateurId, n.cleIdempotence))
    ) {
      throw new CleDejaEmployee();
    }
    const requete = this.inserer(n);
    this.outbox.push(enveloppeSoumise(requete, randomUUID(), n.xRequestId));
    return requete;
  }

  private inserer(n: NouvelleRequete): Requete {
    this.horloge += 1000;
    const date = new Date(this.horloge);
    const requete = Object.assign(new Requete(), {
      id: randomUUID(),
      utilisateurId: n.utilisateurId,
      livreId: n.livreId,
      chapitre: n.chapitre,
      type: n.type,
      statut: 'en_attente',
      resultatId: null,
      erreur: null,
      cleIdempotence: n.cleIdempotence,
      creeLe: date,
      majLe: date,
    });
    this.requetes.push(requete);
    return requete;
  }

  async lister(utilisateurId: string) {
    return this.requetes
      .filter((r) => r.utilisateurId === utilisateurId)
      .toSorted((a, b) => b.creeLe.getTime() - a.creeLe.getTime())
      .slice(0, LIMITE_LISTE);
  }

  async trouver(id: string, utilisateurId: string) {
    return (
      this.requetes.find(
        (r) => r.id === id && r.utilisateurId === utilisateurId,
      ) ?? null
    );
  }
}

describe('routes des demandes', () => {
  let depot: DepotEnMemoire;
  let app: NestExpressApplication;
  const lina = randomUUID();
  const autre = randomUUID();

  beforeAll(async () => {
    depot = new DepotEnMemoire();
    const module = await Test.createTestingModule({
      imports: [RequetesModule],
    })
      .overrideProvider(DepotRequetes)
      .useValue(depot)
      .compile();
    app = module.createNestApplication<NestExpressApplication>({
      logger: false,
    });
    configurerApplication(app);
    await app.init();
  });

  beforeEach(() => {
    depot.requetes.length = 0;
    depot.outbox.length = 0;
    depot.courseSurLaCle = undefined;
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const identite = (id: string) => ({
    'x-utilisateur-id': id,
    'x-utilisateur-role': 'etudiant',
  });
  const demander = (
    corps: object = CORPS,
    entetes: Record<string, string> = identite(lina),
  ) => http().post(REQUETES).set(entetes).send(corps);

  const probleme = (rep: request.Response, statut: number) => {
    expect(rep.status).toBe(statut);
    expect(rep.type).toBe('application/problem+json');
    expect(rep.body).toMatchObject({
      status: statut,
      instance: expect.any(String),
    });
  };

  describe('POST /api/v1/requetes', () => {
    it('accepte une demande : 202, Location et statut en_attente', async () => {
      const rep = await demander();
      expect(rep.status).toBe(202);
      expect(rep.body).toEqual({
        id: expect.stringMatching(UUID_V4),
        livreId: CORPS.livreId,
        chapitre: 2,
        type: 'RESUME',
        statut: 'en_attente',
        resultatId: null,
        erreur: null,
        creeLe: expect.any(String),
        majLe: expect.any(String),
      });
      expect(rep.headers.location).toBe(`${REQUETES}/${rep.body.id}`);
    });

    it('écrit son message requete.soumise dans l’outbox, avec le x-request-id', async () => {
      const rep = await demander().set('x-request-id', 'essai-outbox');
      expect(depot.outbox).toHaveLength(1);
      expect(depot.outbox[0]).toMatchObject({
        type: 'requete.soumise',
        correlationId: 'essai-outbox',
        data: { requeteId: rep.body.id, utilisateurId: lina, ...CORPS },
      });
    });

    it('même clé, même utilisateur : 200 et la même demande, sans nouveau message', async () => {
      const premiere = await demander().set('idempotency-key', 'cle-1');
      const seconde = await demander().set('idempotency-key', 'cle-1');
      expect(premiere.status).toBe(202);
      expect(seconde.status).toBe(200);
      expect(seconde.body).toEqual(premiere.body);
      expect(seconde.headers.location).toBe(premiere.headers.location);
      expect(depot.requetes).toHaveLength(1);
      expect(depot.outbox).toHaveLength(1);
    });

    it('la même clé, pour un autre utilisateur, crée une autre demande', async () => {
      await demander().set('idempotency-key', 'cle-1');
      const rep = await demander(CORPS, identite(autre)).set(
        'idempotency-key',
        'cle-1',
      );
      expect(rep.status).toBe(202);
      expect(depot.requetes).toHaveLength(2);
    });

    it('sans clé, chaque envoi crée une demande', async () => {
      await demander();
      await demander();
      expect(depot.requetes).toHaveLength(2);
    });

    it('deux envois simultanés de la même clé : le second relit la demande du premier', async () => {
      depot.courseSurLaCle = {
        utilisateurId: lina,
        ...CORPS,
        type: 'RESUME',
        cleIdempotence: 'cle-course',
        xRequestId: 'autre-envoi',
      };
      const rep = await demander().set('idempotency-key', 'cle-course');
      expect(rep.status).toBe(200);
      expect(rep.body.id).toBe(depot.requetes[0].id);
      expect(depot.requetes).toHaveLength(1);
    });

    it('401 sans identité transmise par la passerelle', async () => {
      probleme(await demander(CORPS, {}), 401);
      probleme(
        await demander(CORPS, { 'x-utilisateur-id': 'pas-un-uuid' }),
        401,
      );
      expect(depot.requetes).toHaveLength(0);
    });

    it.each<[string, object]>([
      ['type TRADUCTION', { ...CORPS, type: 'TRADUCTION' }],
      ['chapitre 0', { ...CORPS, chapitre: 0 }],
      ['chapitre 1.5', { ...CORPS, chapitre: 1.5 }],
      ['chapitre en texte', { ...CORPS, chapitre: '2' }],
      ['livreId absent', { chapitre: 2, type: 'AUDIO' }],
      ['livreId mal formé', { ...CORPS, livreId: 'abc' }],
      ['champ inconnu', { ...CORPS, utilisateurId: lina }],
    ])('400 pour un corps invalide (%s)', async (_, corps) => {
      probleme(await demander(corps), 400);
      expect(depot.requetes).toHaveLength(0);
    });

    it.each([
      ['vide', ''],
      ['trop longue', 'x'.repeat(201)],
      ['accentuée', 'clé'],
    ])('400 pour une Idempotency-Key %s', async (_, cle) => {
      probleme(await demander().set('idempotency-key', cle), 400);
    });

    it('accepte une clé de 200 caractères', async () => {
      expect(
        (await demander().set('idempotency-key', 'x'.repeat(200))).status,
      ).toBe(202);
    });
  });

  describe('GET /api/v1/requetes', () => {
    it('renvoie les demandes de l’utilisateur, de la plus récente à la plus ancienne', async () => {
      const a = await demander({ ...CORPS, chapitre: 1 });
      await demander(CORPS, identite(autre));
      const b = await demander({ ...CORPS, chapitre: 3, type: 'AUDIO' });
      const rep = await http().get(REQUETES).set(identite(lina));
      expect(rep.status).toBe(200);
      expect(rep.body.map((r: { id: string }) => r.id)).toEqual([
        b.body.id,
        a.body.id,
      ]);
    });

    it(`s’arrête aux ${LIMITE_LISTE} plus récentes`, async () => {
      for (let i = 0; i < LIMITE_LISTE + 3; i += 1) await demander();
      const rep = await http().get(REQUETES).set(identite(lina));
      expect(rep.body).toHaveLength(LIMITE_LISTE);
    });

    it('401 sans identité', async () => {
      probleme(await http().get(REQUETES), 401);
    });
  });

  describe('GET /api/v1/requetes/{id}', () => {
    it('renvoie sa propre demande', async () => {
      const creee = await demander();
      const rep = await http()
        .get(`${REQUETES}/${creee.body.id}`)
        .set(identite(lina));
      expect(rep.status).toBe(200);
      expect(rep.body).toEqual(creee.body);
    });

    it('404, jamais 403, pour la demande d’un autre utilisateur', async () => {
      const creee = await demander();
      probleme(
        await http().get(`${REQUETES}/${creee.body.id}`).set(identite(autre)),
        404,
      );
    });

    it.each([randomUUID(), 'pas-un-uuid'])('404 pour %s', async (id) => {
      probleme(await http().get(`${REQUETES}/${id}`).set(identite(lina)), 404);
    });
  });
});
