import {
  Body,
  Controller,
  Get,
  HttpCode,
  Logger,
  Module,
  Post,
  Res,
} from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import {
  HealthIndicatorService,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { Test } from '@nestjs/testing';
import { IsString } from 'class-validator';
import type { Response } from 'express';
import request from 'supertest';
import { configurerApplication } from '../src/application.js';
import { JournalJson } from '../src/commun/journal-json.js';
import { Probleme } from '../src/commun/probleme.js';
import { EtatKafka } from '../src/kafka/etat-kafka.js';
import { SanteModule } from '../src/sante/sante.module.js';

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

class CorpsEssai {
  @IsString({ message: '« nom » : texte attendu.' })
  nom: string;
}

/** Routes d'essai : elles n'existent que dans ce test. */
@Controller('essai')
class EssaiController {
  private readonly journal = new Logger('Essai');

  @Post()
  @HttpCode(200)
  recevoir(@Body() corps: CorpsEssai): CorpsEssai {
    this.journal.log('corps reçu');
    return corps;
  }

  @Get('panne')
  panne(): never {
    throw Object.assign(new Error('détail interne'), {
      parameters: ['valeur-secrete'],
    });
  }

  @Get('base')
  sansBase(): never {
    throw Object.assign(new Error('connect ECONNREFUSED 10.0.0.1:5432'), {
      code: 'ECONNREFUSED',
    });
  }

  @Get('refus')
  refus(): never {
    throw new Probleme(403, 'Réservé aux enseignants.');
  }

  @Get('coupure')
  coupure(@Res() reponse: Response): never {
    reponse.write('début');
    throw new Error('panne en cours de réponse');
  }
}

@Module({ imports: [SanteModule], controllers: [EssaiController] })
class ModuleEssai {}

describe('socle HTTP du service', () => {
  let app: NestExpressApplication;
  let baseDisponible = true;
  let kafkaDisponible = true;
  let sorties: string[];

  const lignes = () =>
    sorties
      .join('')
      .split('\n')
      .filter((l) => l.startsWith('{'))
      .map((l) => JSON.parse(l) as Record<string, unknown>);

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [ModuleEssai] })
      .overrideProvider(TypeOrmHealthIndicator)
      .useFactory({
        inject: [HealthIndicatorService],
        factory: (indicateurs: HealthIndicatorService) => ({
          pingCheck: (cle: string) =>
            indicateurs.check(cle).attempt(() => {
              if (!baseDisponible) throw new Error('connect ECONNREFUSED');
            }),
        }),
      })
      .overrideProvider(EtatKafka)
      .useFactory({
        inject: [HealthIndicatorService],
        factory: (indicateurs: HealthIndicatorService) => ({
          verifier: () => {
            const indicateur = indicateurs.check('kafka');
            return kafkaDisponible ? indicateur.up() : indicateur.down();
          },
        }),
      })
      .compile();
    app = module.createNestApplication<NestExpressApplication>({
      logger: new JournalJson(),
    });
    configurerApplication(app);
    await app.init();
  });

  beforeEach(() => {
    baseDisponible = true;
    kafkaDisponible = true;
    sorties = [];
    const capter = (morceau: unknown) => {
      sorties.push(String(morceau));
      return true;
    };
    vi.spyOn(process.stdout, 'write').mockImplementation(capter);
    vi.spyOn(process.stderr, 'write').mockImplementation(capter);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('répond 200 sur /sante/vivant et /sante/pret', async () => {
    await http().get('/sante/vivant').expect(200, { statut: 'vivant' });
    await http().get('/sante/pret').expect(200, { statut: 'pret' });
  });

  it.each(['la base', 'Kafka'])(
    'répond 503 sur /sante/pret seulement, sans %s',
    async (panne) => {
      if (panne === 'Kafka') kafkaDisponible = false;
      else baseDisponible = false;
      await http().get('/sante/vivant').expect(200);
      const rep = await http().get('/sante/pret').expect(503);
      expect(rep.type).toBe('application/problem+json');
      expect(JSON.parse(rep.text)).toEqual({
        type: 'about:blank',
        title: 'Service indisponible',
        status: 503,
        detail: 'Une dépendance du service ne répond pas.',
        instance: '/sante/pret',
      });
    },
  );

  it('reprend un x-request-id valide et remplace un invalide', async () => {
    const repris = await http()
      .get('/sante/vivant')
      .set('x-request-id', 'essai_42-a');
    expect(repris.headers['x-request-id']).toBe('essai_42-a');

    for (const invalide of ['avec espace', 'a'.repeat(129)]) {
      const rep = await http()
        .get('/sante/vivant')
        .set('x-request-id', invalide);
      expect(rep.headers['x-request-id']).toMatch(UUID_V4);
    }
  });

  it('met le x-request-id dans chaque ligne de journal, après lecture du corps', async () => {
    await http()
      .post('/essai?jeton=secret')
      .set('x-request-id', 'suivi-1')
      .send({ nom: 'Ada' })
      .expect(200, { nom: 'Ada' });
    const lues = () => lignes().filter((l) => l['x-request-id'] === 'suivi-1');
    await vi.waitFor(() => expect(lues()).toHaveLength(2));
    const suivies = lues();
    expect(suivies.map((l) => l.context)).toEqual(['Essai', 'Http']);
    expect(suivies[1].message).toMatch(/^POST \/essai 200 \d+ ms$/);
    expect(sorties.join('')).not.toContain('secret');
  });

  it('refuse un champ invalide ou inconnu : 400', async () => {
    const rep = await http()
      .post('/essai')
      .send({ nom: 3, role: 'enseignant' })
      .expect(400);
    const { detail } = JSON.parse(rep.text) as { detail: string };
    expect(detail).toContain('« nom » : texte attendu.');
    expect(detail).toContain('« role » : champ inconnu.');
  });

  it('refuse un JSON mal formé : 400, avec un x-request-id', async () => {
    const rep = await http()
      .post('/essai')
      .set('content-type', 'application/json')
      .send('{"nom":')
      .expect(400);
    expect(rep.type).toBe('application/problem+json');
    expect(rep.headers['x-request-id']).toMatch(UUID_V4);
    expect(JSON.parse(rep.text)).toMatchObject({
      status: 400,
      detail: "Le corps n'est pas un JSON valide.",
    });
  });

  it('répond 404 à une adresse inconnue, sans message de NestJS', async () => {
    const rep = await http().get('/inconnue?a=1').expect(404);
    expect(rep.type).toBe('application/problem+json');
    expect(JSON.parse(rep.text)).toMatchObject({ instance: '/inconnue' });
    expect(rep.text).not.toContain('Cannot GET');
  });

  it("renvoie le détail d'un Probleme", async () => {
    const rep = await http().get('/essai/refus').expect(403);
    expect(JSON.parse(rep.text)).toMatchObject({
      title: 'Accès refusé',
      detail: 'Réservé aux enseignants.',
    });
  });

  it('cache une erreur interne au client et ses paramètres au journal', async () => {
    const rep = await http().get('/essai/panne').expect(500);
    expect(rep.text).not.toContain('détail interne');
    const erreur = lignes().find((l) => l.level === 'error');
    expect(erreur?.stack).toContain('détail interne');
    expect(sorties.join('')).not.toContain('valeur-secrete');
  });

  it('répond 503 si la base ne répond pas, sans dire son adresse au client', async () => {
    const rep = await http().get('/essai/base').expect(503);
    expect(rep.type).toBe('application/problem+json');
    expect(JSON.parse(rep.text)).toMatchObject({
      status: 503,
      detail: 'Une dépendance du service ne répond pas.',
    });
    expect(rep.text).not.toContain('10.0.0.1');
    expect(lignes().find((l) => l.level === 'error')?.message).toBe(
      'Base indisponible : connect ECONNREFUSED 10.0.0.1:5432',
    );
  });

  it('coupe une réponse déjà commencée, et le journal le dit', async () => {
    await expect(http().get('/essai/coupure')).rejects.toThrow();
    await vi.waitFor(() =>
      expect(lignes().map((l) => l.message)).toContainEqual(
        expect.stringMatching(/^GET \/essai\/coupure interrompue \d+ ms$/),
      ),
    );
  });
});
