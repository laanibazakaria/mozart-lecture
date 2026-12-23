import { randomUUID } from 'node:crypto';
import {
  request as requeteHttp,
  type IncomingMessage,
  type OutgoingHttpHeaders,
  type RequestListener,
} from 'node:http';
import { setTimeout as attendre } from 'node:timers/promises';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { demarrer, fauxService, type FauxService } from './doubles.js';

const IDENTITE = { id: randomUUID(), role: 'enseignant' } as const;
const LIVRES = '/api/v1/livres';
const MEDIA = `/api/v1/medias/${'a'.repeat(24)}`;
const ENVOI = `${LIVRES}/${randomUUID()}/contenu`;
/** Délai des essais, à la place des 10 s. */
const DELAI = 500;

const repondreJson: RequestListener = (requete, reponse) => {
  requete.resume();
  requete.on('end', () => reponse.end('{}'));
};

const verifierProbleme = async (
  reponse: Response,
  statut: number,
  title: string,
  detail: string,
  instance: string,
) => {
  expect(reponse.status).toBe(statut);
  expect(reponse.headers.get('content-type')).toMatch(
    'application/problem+json',
  );
  expect(await reponse.json()).toEqual({
    type: 'about:blank',
    title,
    status: statut,
    detail,
    instance,
  });
};

// Des centaines d'appels par test : plus de temps que les 5 s par défaut, si la machine est chargée.
describe('limite de débit', { timeout: 30_000 }, () => {
  let service: FauxService;
  let auth: FauxService;
  let app: NestExpressApplication;
  let base: string;

  // Une passerelle neuve par test, avec la vraie limite : son compteur est à zéro.
  beforeEach(async () => {
    service = await fauxService(repondreJson);
    auth = await fauxService(repondreJson);
    app = await demarrer({
      CATALOGUE_URL: service.url,
      REQUETES_URL: service.url,
      JWKS_URL: `${auth.url}/jwks`,
    });
    await app.listen(0, '127.0.0.1');
    base = await app.getUrl();
  });

  afterEach(async () => {
    vi.useRealTimers();
    await app.close();
    await service.fermer();
    await auth.fermer();
  });

  /** Statuts de plusieurs demandes, envoyées par paquets. */
  const envoyer = async (
    nombre: number,
    faire: (rang: number) => Promise<Response>,
  ) => {
    const statuts: number[] = [];
    for (let debut = 0; debut < nombre; debut += 20) {
      const taille = Math.min(20, nombre - debut);
      const paquet = await Promise.all(
        Array.from({ length: taille }, async (_, i) => {
          const rep = await faire(debut + i);
          await rep.arrayBuffer();
          return rep.status;
        }),
      );
      statuts.push(...paquet);
    }
    return statuts;
  };

  const epuiser = () => envoyer(300, () => fetch(base + LIVRES));

  it('300 demandes toutes routes ensemble, puis 429', async () => {
    const chemins = [LIVRES, '/api/v1/requetes', '/inconnue'];
    const statuts = await envoyer(300, (i) => fetch(base + chemins[i % 3]));
    // Publique, réservée sans jeton, hors contrat : toutes comptent.
    const compter = (s: number) => statuts.filter((x) => x === s).length;
    expect([200, 401, 404, 429].map(compter)).toEqual([100, 100, 100, 0]);

    for (const chemin of chemins) {
      const rep = await fetch(base + chemin, {
        headers: { 'x-request-id': 'suivi-429' },
      });
      expect(rep.headers.get('x-request-id')).toBe('suivi-429');
      const pause = Number(rep.headers.get('retry-after'));
      expect(pause).toBeGreaterThan(0);
      expect(pause).toBeLessThanOrEqual(60);
      await verifierProbleme(
        rep,
        429,
        'Trop de requêtes',
        'Trop de requêtes en peu de temps. Réessayez un peu plus tard.',
        chemin,
      );
    }
    expect(service.recues).toHaveLength(100);
  });

  it('passe avant le jeton : au-delà, il n’est même pas vérifié', async () => {
    await epuiser();
    const entete = Buffer.from('{"alg":"RS256","kid":"a"}').toString(
      'base64url',
    );
    const rep = await fetch(`${base}/api/v1/requetes`, {
      headers: { authorization: `Bearer ${entete}.e30.AAAA` },
    });
    expect(rep.status).toBe(429);
    // Vérifier ce jeton aurait demandé sa clé à auth.
    expect(auth.recues).toHaveLength(0);
  });

  it('ne compte ni ne limite /sante', async () => {
    const statuts = await envoyer(310, () => fetch(`${base}/sante/vivant`));
    expect(new Set(statuts)).toEqual(new Set([200]));
    expect(new Set(await epuiser())).toEqual(new Set([200]));
    expect((await fetch(base + LIVRES)).status).toBe(429);
    expect((await fetch(`${base}/sante/vivant`)).status).toBe(200);
  });

  it('un faux X-Forwarded-For ne donne pas un nouveau compteur', async () => {
    const statuts = await envoyer(310, (i) =>
      fetch(base + LIVRES, {
        headers: {
          'x-forwarded-for': `203.0.113.${i % 250}`,
          'x-real-ip': `203.0.113.${i % 250}`,
          forwarded: `for=203.0.113.${i % 250}`,
        },
      }),
    );
    expect(statuts.filter((s) => s === 200)).toHaveLength(300);
    expect(statuts.filter((s) => s === 429)).toHaveLength(10);
  });

  it('compte chaque adresse IP à part', async () => {
    await epuiser();
    expect((await fetch(base + LIVRES)).status).toBe(429);
    const statut = await new Promise((ok, echec) => {
      requeteHttp(base + LIVRES, { localAddress: '127.0.0.2' }, (rep) => {
        rep.resume();
        ok(rep.statusCode);
      })
        .on('error', echec)
        .end();
    });
    expect(statut).toBe(200);
  });

  it('se libère après une minute, même si le client a insisté', async () => {
    await epuiser();
    const depart = Date.now();
    vi.useFakeTimers({ toFake: ['Date'], now: depart + 50_000 });
    expect((await fetch(base + LIVRES)).status).toBe(429);
    vi.setSystemTime(depart + 61_000);
    expect((await fetch(base + LIVRES)).status).toBe(200);
  });
});

describe('pannes des services', () => {
  let catalogue: FauxService;
  let contenu: FauxService;
  let app: NestExpressApplication;
  let base: string;
  let repondre: RequestListener;

  beforeAll(async () => {
    catalogue = await fauxService(repondreJson);
    contenu = await fauxService((q, r) => repondre(q, r));
    // AUTH_URL et REQUETES_URL restent sur un port fermé : ces services sont arrêtés.
    app = await demarrer(
      {
        CATALOGUE_URL: catalogue.url,
        CONTENU_URL: contenu.url,
        DELAI_SERVICE_MS: String(DELAI),
      },
      { identite: IDENTITE },
    );
    await app.listen(0, '127.0.0.1');
    base = await app.getUrl();
  });

  beforeEach(() => {
    contenu.recues.length = 0;
  });

  afterAll(async () => {
    await app.close();
    await catalogue.fermer();
    await contenu.fermer();
  });

  const suivi = { headers: { 'x-request-id': 'suivi-panne' } };

  /** Appel qui garde ce qui est arrivé, même si la connexion est coupée ensuite. */
  const ouvrir = (
    chemin: string,
    methode = 'GET',
    headers: OutgoingHttpHeaders = {},
  ) => {
    const envoi = requeteHttp(base + chemin, { method: methode, headers });
    const fin = new Promise<{
      statut?: number;
      corps: string;
      coupee: boolean;
    }>((ok, echec) => {
      envoi.on('error', echec);
      envoi.on('response', (rep: IncomingMessage) => {
        let corps = '';
        rep.on('data', (morceau) => (corps += String(morceau)));
        rep.on('error', () => undefined);
        rep.on('close', () =>
          ok({ statut: rep.statusCode, corps, coupee: !rep.complete }),
        );
      });
    });
    return { envoi, fin };
  };

  it.each([
    ['arrêté', '/api/v1/requetes'],
    ['qui coupe la connexion', MEDIA],
  ])('service %s : 502', async (_, chemin) => {
    repondre = (_requete, reponse) => reponse.destroy();
    const rep = await fetch(base + chemin, suivi);
    expect(rep.headers.get('x-request-id')).toBe('suivi-panne');
    await verifierProbleme(
      rep,
      502,
      'Service injoignable',
      'Le service demandé est injoignable ou a coupé la connexion.',
      chemin,
    );
  });

  it('service muet : 504 après le délai, et le service est libéré', async () => {
    let liberer = () => {};
    const libere = new Promise<void>((ok) => (liberer = ok));
    repondre = (_, reponse) => void reponse.on('close', liberer);
    const depart = performance.now();
    const rep = await fetch(base + MEDIA, suivi);
    const duree = performance.now() - depart;
    expect(duree).toBeGreaterThan(DELAI * 0.9);
    expect(duree).toBeLessThan(DELAI * 3);
    expect(rep.headers.get('x-request-id')).toBe('suivi-panne');
    await verifierProbleme(
      rep,
      504,
      'Délai dépassé',
      "Le service demandé n'a pas répondu à temps.",
      MEDIA,
    );
    await libere;
  });

  it('service qui reçoit un gros envoi sans le lire : 504', async () => {
    repondre = () => undefined;
    const rep = await fetch(base + ENVOI, {
      method: 'PUT',
      body: Buffer.alloc(8_000_000),
    });
    expect(rep.status).toBe(504);
  });

  it('un audio en cours n’est pas coupé, même avec une pause plus longue que le délai', async () => {
    repondre = async (_, reponse) => {
      reponse.writeHead(200, { 'content-length': 9 });
      for (const morceau of ['abc', 'def', 'ghi']) {
        reponse.write(morceau);
        await attendre(DELAI * 1.6);
      }
      reponse.end();
    };
    const { envoi, fin } = ouvrir(MEDIA);
    envoi.end();
    expect(await fin).toEqual({
      statut: 200,
      corps: 'abcdefghi',
      coupee: false,
    });
  });

  it('un envoi lent mais actif, plus long que le délai, aboutit', async () => {
    let recu = 0;
    repondre = (requete, reponse) => {
      requete.on('data', (morceau: Buffer) => (recu += morceau.length));
      requete.on('end', () => reponse.end('{}'));
    };
    const { envoi, fin } = ouvrir(ENVOI, 'PUT');
    const depart = performance.now();
    for (let i = 0; i < 10; i += 1) {
      envoi.write('x'.repeat(1000));
      await attendre(DELAI * 0.3);
    }
    envoi.end();
    expect((await fin).statut).toBe(200);
    expect(performance.now() - depart).toBeGreaterThan(DELAI * 2.5);
    expect(recu).toBe(10_000);
  });

  it('un envoi terminé, puis un service muet : 504', async () => {
    repondre = (requete) => requete.resume();
    const { envoi, fin } = ouvrir(ENVOI, 'PUT');
    envoi.write('debut');
    await attendre(DELAI * 0.5);
    envoi.end('fin');
    expect((await fin).statut).toBe(504);
  });

  it.each<[string, OutgoingHttpHeaders]>([
    ['de taille annoncée', { 'content-length': 1000 }],
    ['en morceaux', { 'transfer-encoding': 'chunked' }],
  ])(
    'panne au milieu d’une réponse %s : connexion coupée, sans texte ajouté',
    async (_, entetes) => {
      repondre = (_requete, reponse) => {
        reponse.writeHead(200, { 'content-type': 'audio/wav', ...entetes });
        reponse.write('debut-audio', () =>
          setTimeout(() => reponse.destroy(), 50),
        );
      };
      const { envoi, fin } = ouvrir(MEDIA);
      envoi.end();
      expect(await fin).toEqual({
        statut: 200,
        corps: 'debut-audio',
        coupee: true,
      });
    },
  );

  it('la panne d’un service ne bloque pas les autres', async () => {
    repondre = () => undefined;
    const bloquees = Array.from({ length: 50 }, () => fetch(base + MEDIA));
    await vi.waitFor(() => expect(contenu.recues).toHaveLength(50));

    // 50 demandes attendent contenu, requetes est arrêté : catalogue répond toujours.
    expect((await fetch(`${base}/api/v1/requetes`)).status).toBe(502);
    let finies = 0;
    for (const appel of bloquees) void appel.then(() => (finies += 1));
    const autres = await Promise.all(
      Array.from({ length: 20 }, () => fetch(base + LIVRES)),
    );
    expect(autres.every((r) => r.status === 200)).toBe(true);
    expect(finies).toBe(0);

    const statuts = (await Promise.all(bloquees)).map((r) => r.status);
    expect(new Set(statuts)).toEqual(new Set([504]));
    repondre = repondreJson;
    expect((await fetch(base + MEDIA)).status).toBe(200);
  });
});
