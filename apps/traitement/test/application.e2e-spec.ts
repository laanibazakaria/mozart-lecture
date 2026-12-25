import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from 'node:http';
import type { AddressInfo } from 'node:net';
import { Controller, Get, Logger, Module, Res } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { HealthIndicatorService } from '@nestjs/terminus';
import { Test } from '@nestjs/testing';
import type { Response } from 'express';
import request from 'supertest';
import { configurerApplication } from '../src/application.js';
import { JournalJson } from '../src/commun/journal-json.js';
import { lireConfiguration } from '../src/config.js';
import { EtatKafka } from '../src/kafka/etat-kafka.js';
import { SanteModule } from '../src/sante/sante.module.js';

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Routes d'essai : elles n'existent que dans ce test. */
@Controller('essai')
class EssaiController {
  private readonly journal = new Logger('Essai');

  @Get()
  lire(): string {
    this.journal.log('requête reçue');
    return 'ok';
  }

  @Get('panne')
  panne(): never {
    throw new Error('détail interne');
  }

  @Get('coupure')
  coupure(@Res() reponse: Response): never {
    reponse.write('début');
    throw new Error('panne en cours de réponse');
  }
}

describe('socle HTTP du service', () => {
  let app: NestExpressApplication;
  let contenu: Server;
  let recues: { chemin?: string; id?: unknown }[];
  let repondre: (requete: IncomingMessage, reponse: ServerResponse) => void;
  let kafkaDisponible = true;
  let sorties: string[];

  const lignes = () =>
    sorties
      .join('')
      .split('\n')
      .filter((l) => l.startsWith('{'))
      .map((l) => JSON.parse(l) as Record<string, unknown>);

  beforeAll(async () => {
    // Faux service contenu, sur un port libre choisi par le système.
    contenu = createServer((requete, reponse) => {
      recues.push({
        chemin: requete.url,
        id: requete.headers['x-request-id'],
      });
      repondre(requete, reponse);
    });
    await new Promise<void>((suite) => {
      contenu.listen(0, '127.0.0.1', suite);
    });
    const { port } = contenu.address() as AddressInfo;

    @Module({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          // Ni .env ni variables de la machine : les vrais services sont hors d'atteinte.
          ignoreEnvFile: true,
          validate: () =>
            lireConfiguration({ CONTENU_URL: `http://127.0.0.1:${port}` }),
        }),
        SanteModule,
      ],
      controllers: [EssaiController],
    })
    class ModuleEssai {}

    const module = await Test.createTestingModule({
      imports: [ModuleEssai],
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
    recues = [];
    kafkaDisponible = true;
    repondre = (_requete, reponse) => reponse.end('{"statut":"pret"}');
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
    contenu.closeAllConnections();
    contenu.close();
  });

  const http = () => request(app.getHttpServer());

  it('répond 200 sur /sante/vivant, sans interroger contenu', async () => {
    await http().get('/sante/vivant').expect(200, { statut: 'vivant' });
    expect(recues).toEqual([]);
  });

  it('répond 200 sur /sante/pret si contenu est prêt, et lui passe le x-request-id', async () => {
    await http()
      .get('/sante/pret')
      .set('x-request-id', 'sonde-1')
      .expect(200, { statut: 'pret' });
    expect(recues).toEqual([{ chemin: '/sante/pret', id: 'sonde-1' }]);
  });

  it.each<[string, string, typeof repondre]>([
    [
      'répond 503',
      'contenu répond 503',
      (_requete, reponse) => reponse.writeHead(503).end(),
    ],
    [
      'coupe la connexion',
      'contenu injoignable',
      (requete) => requete.socket.destroy(),
    ],
    ['ne répond pas', 'contenu injoignable', () => undefined],
  ])(
    'répond 503 sur /sante/pret seulement, quand contenu %s',
    async (_, cause, comportement) => {
      repondre = comportement;
      const debut = performance.now();
      const rep = await http().get('/sante/pret').expect(503);
      // Docker n'attend pas la sonde plus de 5 s.
      expect(performance.now() - debut).toBeLessThan(4500);
      expect(rep.type).toBe('application/problem+json');
      expect(JSON.parse(rep.text)).toEqual({
        type: 'about:blank',
        title: 'Service indisponible',
        status: 503,
        detail: 'Une dépendance du service ne répond pas.',
        instance: '/sante/pret',
      });
      expect(sorties.join('')).toContain(cause);
      await http().get('/sante/vivant').expect(200);
    },
  );

  it('répond 503 sur /sante/pret seulement, sans Kafka', async () => {
    kafkaDisponible = false;
    await http().get('/sante/pret').expect(503);
    await http().get('/sante/vivant').expect(200);
  });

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

  it('met le x-request-id dans chaque ligne de journal, sans les paramètres', async () => {
    await http()
      .get('/essai?jeton=secret')
      .set('x-request-id', 'suivi-1')
      .expect(200);
    const lues = () => lignes().filter((l) => l['x-request-id'] === 'suivi-1');
    await vi.waitFor(() => expect(lues()).toHaveLength(2));
    const suivies = lues();
    expect(suivies.map((l) => l.context)).toEqual(['Essai', 'Http']);
    expect(suivies[1].message).toMatch(/^GET \/essai 200 \d+ ms$/);
    expect(sorties.join('')).not.toContain('secret');
  });

  it('n’écrit rien pour une sonde réussie', async () => {
    await http().get('/sante/pret').expect(200);
    await http().get('/essai').expect(200);
    await vi.waitFor(() => expect(sorties.join('')).toContain('GET /essai'));
    expect(sorties.join('')).not.toContain('/sante/pret');
  });

  it.each(['/inconnue?a=1', '/%E0'])(
    'répond en Problem Details, sans message de NestJS, à %s',
    async (chemin) => {
      const rep = await http().get(chemin);
      expect([400, 404]).toContain(rep.status);
      expect(rep.type).toBe('application/problem+json');
      expect(JSON.parse(rep.text)).toMatchObject({
        status: rep.status,
        instance: chemin.split('?')[0],
      });
      expect(rep.text).not.toContain('Cannot GET');
    },
  );

  it('cache une erreur interne au client, pas au journal', async () => {
    const rep = await http().get('/essai/panne').expect(500);
    expect(rep.text).not.toContain('détail interne');
    const erreur = lignes().find((l) => l.level === 'error');
    expect(erreur?.stack).toContain('détail interne');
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
