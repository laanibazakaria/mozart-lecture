import type { ServerResponse } from 'node:http';
import {
  Controller,
  Get,
  Logger,
  Module,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import request from 'supertest';
import { JournalJson } from '../src/commun/journal-json.js';
import { demarrer, fauxService, type FauxService } from './doubles.js';

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Routes d'essai : elles n'existent que dans ce test. */
@Controller('essai')
class EssaiController {
  private readonly journal = new Logger('Essai');

  @Post()
  async lireFlux(@Req() requete: Request): Promise<object> {
    this.journal.log('corps en cours de lecture');
    let recu = '';
    for await (const morceau of requete) recu += String(morceau);
    return { recu, corpsDejaLu: requete.body !== undefined };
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

@Module({ controllers: [EssaiController] })
class ModuleEssai {}

describe('base de la passerelle', () => {
  let app: NestExpressApplication;
  let auth: FauxService;
  let repondreJwks: (reponse: ServerResponse) => void;
  let sorties: string[];

  const lignes = () =>
    sorties
      .join('')
      .split('\n')
      .filter((l) => l.startsWith('{'))
      .map((l) => JSON.parse(l) as Record<string, unknown>);
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    auth = await fauxService((_, reponse) => repondreJwks(reponse));
    app = await demarrer(
      { JWKS_URL: `${auth.url}/.well-known/jwks.json` },
      { modules: [ModuleEssai], journal: new JournalJson() },
    );
  });

  beforeEach(() => {
    repondreJwks = (reponse) => reponse.end('{"keys":[{"kid":"essai"}]}');
    auth.recues.length = 0;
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
    await auth.fermer();
  });

  it('répond 200 sur /sante/vivant, sans interroger auth', async () => {
    await http().get('/sante/vivant').expect(200, { statut: 'vivant' });
    expect(auth.recues).toHaveLength(0);
  });

  it('répond 200 sur /sante/pret si auth publie une clé, et propage x-request-id', async () => {
    await http()
      .get('/sante/pret')
      .set('x-request-id', 'suivi-sante')
      .expect(200, { statut: 'pret' });
    expect(auth.recues[0].url).toBe('/.well-known/jwks.json');
    expect(auth.recues[0].headers['x-request-id']).toBe('suivi-sante');
  });

  it.each<[string, (reponse: ServerResponse) => void]>([
    ['répond 500', (r) => r.writeHead(500).end('{"keys":[{}]}')],
    ['ne publie aucune clé', (r) => r.end('{"keys":[]}')],
    ['ne renvoie pas du JSON', (r) => r.end('bonjour')],
    ['redirige', (r) => r.writeHead(302, { location: '/ailleurs' }).end()],
    ['coupe la connexion', (r) => r.destroy()],
    ['ne répond pas en 3 s', () => undefined],
  ])('répond 503 sur /sante/pret si auth %s', async (_, reponse) => {
    repondreJwks = reponse;
    const rep = await http().get('/sante/pret').expect(503);
    expect(rep.type).toBe('application/problem+json');
    expect(JSON.parse(rep.text)).toEqual({
      type: 'about:blank',
      title: 'Service indisponible',
      status: 503,
      detail: 'Une dépendance du service ne répond pas.',
      instance: '/sante/pret',
    });
    await http().get('/sante/vivant').expect(200);
  });

  it('reprend un x-request-id valide et remplace un invalide', async () => {
    for (const valide of ['essai_42-a', 'a'.repeat(128)]) {
      const rep = await http().get('/sante/vivant').set('x-request-id', valide);
      expect(rep.headers['x-request-id']).toBe(valide);
    }
    for (const invalide of ['avec espace', 'a'.repeat(129), 'é', 'a,b']) {
      const rep = await http()
        .get('/sante/vivant')
        .set('x-request-id', Buffer.from(invalide).toString('latin1'));
      expect(rep.headers['x-request-id']).toMatch(UUID_V4);
    }
  });

  it.each([
    ['GET', '/'],
    ['GET', '/inconnue?jeton=secret'],
    ['GET', '/sante'],
    ['POST', '/sante/vivant'],
    ['DELETE', '/api/v1/livres'],
    ['GET', '/internal/livres/1/chapitres/1'],
    ['POST', '/internal/resultats'],
    ['GET', '/.well-known/jwks.json'],
    ['GET', '/%E0%A4%A'],
  ])('%s %s : 404 en Problem Details', async (methode, adresse) => {
    const agent = http();
    const rep = await (methode === 'POST'
      ? agent.post(adresse).type('json').send('{"mal formé')
      : methode === 'DELETE'
        ? agent.delete(adresse)
        : agent.get(adresse));
    expect(rep.status).toBe(404);
    expect(rep.type).toBe('application/problem+json');
    expect(rep.headers['x-request-id']).toMatch(UUID_V4);
    expect(rep.headers['x-powered-by']).toBeUndefined();
    expect(JSON.parse(rep.text)).toEqual({
      type: 'about:blank',
      title: 'Ressource introuvable',
      status: 404,
      detail: 'Aucune ressource à cette adresse.',
      instance: adresse.split('?')[0],
    });
  });

  it('laisse le corps en flux : NestJS ne le lit pas', async () => {
    await http()
      .post('/essai')
      .type('json')
      .send('{"a":1}')
      .expect(201, { recu: '{"a":1}', corpsDejaLu: false });
  });

  it('met le x-request-id dans chaque ligne, sans les paramètres d’adresse', async () => {
    await http()
      .post('/essai?jeton=secret')
      .set('x-request-id', 'suivi-1')
      .expect(201);
    const suivies = () =>
      lignes().filter((l) => l['x-request-id'] === 'suivi-1');
    await vi.waitFor(() => expect(suivies()).toHaveLength(2));
    expect(suivies().map((l) => l.context)).toEqual(['Essai', 'Http']);
    expect(suivies()[1].message).toMatch(/^POST \/essai 201 \d+ ms$/);
    expect(sorties.join('')).not.toContain('secret');
  });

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
