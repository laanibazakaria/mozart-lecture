import { randomUUID } from 'node:crypto';
import type { ServerResponse } from 'node:http';
import type { NestExpressApplication } from '@nestjs/platform-express';
import {
  exportJWK,
  exportSPKI,
  generateKeyPair,
  SignJWT,
  UnsecuredJWT,
  type CryptoKey,
  type JWK,
} from 'jose';
import { JournalJson } from '../src/commun/journal-json.js';
import { RelaisService } from '../src/relais/relais.service.js';
import { demarrer, fauxService, type FauxService } from './doubles.js';

const ADA = randomUUID();
const KID = 'cle-1';
const RESERVEE = '/api/v1/requetes';
const PUBLIQUE = '/api/v1/livres';

interface Cle {
  privee: CryptoKey;
  publique: CryptoKey;
  jwk: JWK;
}

/** Paire de clés créée pour le test : elle ne sert nulle part ailleurs. */
async function creerCle(kid: string): Promise<Cle> {
  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const jwk = {
    ...(await exportJWK(publicKey)),
    kid,
    alg: 'RS256',
    use: 'sig',
  };
  return { privee: privateKey, publique: publicKey, jwk };
}

describe('jetons et identité', () => {
  let cle1: Cle;
  let cle2: Cle;
  let auth: FauxService;
  let service: FauxService;
  let app: NestExpressApplication;
  let base: string;
  let repondreJwks: (reponse: ServerResponse) => unknown;
  let sorties: string[];

  const publier =
    (...cles: Cle[]) =>
    (reponse: ServerResponse) =>
      reponse.end(JSON.stringify({ keys: cles.map((c) => c.jwk) }));

  beforeAll(async () => {
    [cle1, cle2] = await Promise.all([creerCle(KID), creerCle('cle-2')]);
    auth = await fauxService((_, reponse) => void repondreJwks(reponse));
    service = await fauxService((requete, reponse) => {
      requete.resume();
      reponse.end('{}');
    });
  });

  // Une passerelle neuve par test : son cache de clés est vide.
  beforeEach(async () => {
    repondreJwks = publier(cle1);
    auth.recues.length = 0;
    service.recues.length = 0;
    sorties = [];
    const capter = (morceau: unknown) => {
      sorties.push(String(morceau));
      return true;
    };
    vi.spyOn(process.stdout, 'write').mockImplementation(capter);
    vi.spyOn(process.stderr, 'write').mockImplementation(capter);
    app = await demarrer(
      {
        JWKS_URL: `${auth.url}/.well-known/jwks.json`,
        CATALOGUE_URL: service.url,
        REQUETES_URL: service.url,
      },
      { journal: new JournalJson() },
    );
    await app.listen(0, '127.0.0.1');
    base = await app.getUrl();
  });

  afterEach(async () => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    await app.close();
  });

  afterAll(async () => {
    await auth.fermer();
    await service.fermer();
  });

  const maintenant = () => Math.floor(Date.now() / 1000);

  /** Jeton du contrat ; chaque test n'en change que ce qu'il éprouve. */
  const signer = (
    {
      charge = {},
      entete = {},
    }: { charge?: Record<string, unknown>; entete?: object } = {},
    cle: CryptoKey | Uint8Array = cle1.privee,
  ) =>
    new SignJWT({
      iss: 'mozart-auth',
      aud: 'mozart',
      sub: ADA,
      role: 'etudiant',
      nom: 'Ada',
      iat: maintenant(),
      exp: maintenant() + 3600,
      ...charge,
    })
      .setProtectedHeader({ alg: 'RS256', typ: 'JWT', kid: KID, ...entete })
      .sign(cle);

  const appeler = (
    chemin: string,
    jeton?: string,
    entetes: Record<string, string> = {},
  ) =>
    fetch(base + chemin, {
      headers:
        jeton === undefined
          ? entetes
          : { ...entetes, authorization: `Bearer ${jeton}` },
    });

  const identitesRecues = () =>
    service.recues.map(({ headersDistinct: e }) => ({
      id: e['x-utilisateur-id'],
      role: e['x-utilisateur-role'],
    }));

  describe('jeton valide', () => {
    it.each(['etudiant', 'enseignant'])(
      'le service reçoit l’identité du jeton, rôle %s',
      async (role) => {
        const rep = await appeler(RESERVEE, await signer({ charge: { role } }));
        expect(rep.status).toBe(200);
        expect(identitesRecues()).toEqual([{ id: [ADA], role: [role] }]);
      },
    );

    it('une fausse identité envoyée avec lui est remplacée par la vraie', async () => {
      const rep = await appeler(RESERVEE, await signer(), {
        'x-utilisateur-id': randomUUID(),
        'X-Utilisateur-Role': 'enseignant',
        'x-utilisateur-nom': 'Pirate',
      });
      expect(rep.status).toBe(200);
      expect(identitesRecues()).toEqual([{ id: [ADA], role: ['etudiant'] }]);
      expect(service.recues[0].headers['x-utilisateur-nom']).toBeUndefined();
    });

    it('le jeton ne va ni au service, ni à auth, ni dans le journal', async () => {
      const jeton = await signer();
      const signature = jeton.split('.')[2];
      await appeler(RESERVEE, jeton);
      await appeler(PUBLIQUE, jeton);
      expect(service.recues).toHaveLength(2);
      for (const { rawHeaders, url } of [...service.recues, ...auth.recues]) {
        expect([url, ...rawHeaders].join('\n')).not.toContain(signature);
        expect(rawHeaders.join('\n').toLowerCase()).not.toContain(
          'authorization',
        );
      }
      await vi.waitFor(() =>
        expect(sorties.join('')).toContain(`GET ${PUBLIQUE} 200`),
      );
      expect(sorties.join('')).not.toContain(signature);
    });
  });

  describe('jeton refusé : 401', () => {
    const modifierCharge = (jeton: string, champs: object) => {
      const [entete, charge, signature] = jeton.split('.');
      const contenu = JSON.parse(
        Buffer.from(charge, 'base64url').toString(),
      ) as object;
      const falsifiee = Buffer.from(
        JSON.stringify({ ...contenu, ...champs }),
      ).toString('base64url');
      return `${entete}.${falsifiee}.${signature}`;
    };

    const CAS: [string, () => Promise<string | undefined> | string][] = [
      ['absent', async () => undefined],
      ['vide', () => ''],
      ['qui n’est pas un JWT', () => 'bonjour'],
      [
        'falsifié : rôle changé après la signature',
        async () => modifierCharge(await signer(), { role: 'enseignant' }),
      ],
      [
        'falsifié : signé par une autre clé sous le même kid',
        () => signer({}, cle2.privee),
      ],
      [
        'expiré depuis une seconde',
        () => signer({ charge: { exp: maintenant() - 1 } }),
      ],
      ['sans date d’expiration', () => signer({ charge: { exp: undefined } })],
      ['d’un autre émetteur', () => signer({ charge: { iss: 'autre' } })],
      ['pour une autre audience', () => signer({ charge: { aud: 'autre' } })],
      ['sans audience', () => signer({ charge: { aud: undefined } })],
      [
        'alg none',
        () =>
          new UnsecuredJWT({ role: 'etudiant' })
            .setIssuer('mozart-auth')
            .setAudience('mozart')
            .setSubject(ADA)
            .setExpirationTime('1h')
            .encode(),
      ],
      [
        'HS256, avec la clé publique comme secret',
        async () =>
          signer(
            { entete: { alg: 'HS256' } },
            new TextEncoder().encode(await exportSPKI(cle1.publique)),
          ),
      ],
      [
        'au kid inconnu',
        () => signer({ entete: { kid: 'inconnu' } }, cle2.privee),
      ],
      ['dont sub n’est pas un UUID', () => signer({ charge: { sub: 'ada' } })],
      ['au rôle inconnu', () => signer({ charge: { role: 'admin' } })],
    ];

    it.each(CAS)('%s', async (_, fabriquer) => {
      const jeton = await fabriquer();
      const rep = await appeler(RESERVEE, jeton);
      const texte = await rep.text();
      expect(rep.status).toBe(401);
      expect(rep.headers.get('www-authenticate')).toBe('Bearer');
      expect(rep.headers.get('content-type')).toMatch(
        'application/problem+json',
      );
      // Même réponse pour tous : elle ne dit pas ce qui cloche dans le jeton.
      expect(JSON.parse(texte)).toEqual({
        type: 'about:blank',
        title: 'Authentification requise',
        status: 401,
        detail: 'Jeton absent, invalide ou expiré.',
        instance: RESERVEE,
      });
      expect(service.recues).toHaveLength(0);
    });

    it('un bon jeton présenté autrement que par Bearer', async () => {
      const rep = await fetch(base + RESERVEE, {
        headers: { authorization: `Basic ${await signer()}` },
      });
      expect(rep.status).toBe(401);
    });
  });

  it('une route publique marche avec un mauvais jeton, sans interroger auth', async () => {
    const jetons = [
      'bonjour',
      await signer({ charge: { exp: 1 } }),
      await signer({}, cle2.privee),
    ];
    for (const jeton of jetons) {
      expect((await appeler(PUBLIQUE, jeton)).status).toBe(200);
    }
    expect(identitesRecues()).toEqual(
      jetons.map(() => ({ id: undefined, role: undefined })),
    );
    expect(auth.recues).toHaveLength(0);
  });

  describe('auth en panne, sans clé en cache : 502 ou 504, pas 401', () => {
    it.each<[string, number, (reponse: ServerResponse) => unknown]>([
      ['coupe la connexion', 502, (r) => r.destroy()],
      ['répond 500', 502, (r) => r.writeHead(500).end()],
      ['ne renvoie pas du JSON', 502, (r) => r.end('bonjour')],
      ['renvoie un JWKS mal formé', 502, (r) => r.end('{"keys":3}')],
      ['ne répond pas en 3 s', 504, () => undefined],
      ['commence sa réponse sans la finir', 504, (r) => r.write('{')],
    ])('auth %s : %i', async (_, statut, reponse) => {
      repondreJwks = reponse;
      const jeton = await signer();
      const rep = await appeler(RESERVEE, jeton);
      expect(rep.status).toBe(statut);
      expect(rep.headers.get('www-authenticate')).toBeNull();
      expect(rep.headers.get('x-request-id')).toBeTruthy();
      expect(await rep.json()).toMatchObject({
        status: statut,
        detail: 'La vérification des jetons est indisponible pour le moment.',
      });
      expect(service.recues).toHaveLength(0);
      expect((await appeler(PUBLIQUE, jeton)).status).toBe(200);

      // Auth revient : la passerelle aussi, sans redémarrage.
      repondreJwks = publier(cle1);
      expect((await appeler(RESERVEE, jeton)).status).toBe(200);
    });
  });

  it('ne relaie rien si le client part pendant la lecture des clés', async () => {
    const relayer = vi.spyOn(app.get(RelaisService), 'relayer');
    let publierMaintenant = () => {};
    repondreJwks = (reponse) => {
      publierMaintenant = () => publier(cle1)(reponse);
    };
    const abandon = new AbortController();
    const appel = fetch(base + RESERVEE, {
      headers: { authorization: `Bearer ${await signer()}` },
      signal: abandon.signal,
    }).catch(() => 'abandonné');
    await vi.waitFor(() => expect(auth.recues).toHaveLength(1));
    abandon.abort();
    expect(await appel).toBe('abandonné');
    await vi.waitFor(() =>
      expect(sorties.join('')).toContain(`GET ${RESERVEE} interrompue`),
    );
    publierMaintenant();
    // Une autre demande aboutit ; la première n'a pas ouvert de connexion au service, qui
    // serait restée en attente d'un corps que plus personne n'envoie.
    expect((await appeler(RESERVEE, await signer())).status).toBe(200);
    expect(relayer).toHaveBeenCalledTimes(1);
  });

  describe('clé publique en cache', () => {
    /** Avance l'horloge sans attendre ; seule la date est simulée. */
    const avancer = (ms: number) => {
      const futur = Date.now() + ms;
      vi.useFakeTimers({ toFake: ['Date'], now: futur });
    };

    it('20 demandes, dont 10 simultanées, ne lisent la clé qu’une fois', async () => {
      const jeton = await signer();
      const dix = Array.from({ length: 10 }, () => RESERVEE);
      await Promise.all(dix.map((c) => appeler(c, jeton)));
      for (const chemin of dix) await appeler(chemin, jeton);
      expect(service.recues).toHaveLength(20);
      expect(auth.recues).toHaveLength(1);
      expect(auth.recues[0].url).toBe('/.well-known/jwks.json');
    });

    it('propage le x-request-id de la demande qui lit la clé', async () => {
      await appeler(RESERVEE, await signer(), { 'x-request-id': 'suivi-cle' });
      expect(auth.recues[0].headers['x-request-id']).toBe('suivi-cle');
    });

    it('auth en panne : les jetons restent vérifiés avec la clé en cache', async () => {
      const jeton = await signer();
      await appeler(RESERVEE, jeton);
      repondreJwks = (reponse) => reponse.destroy();
      expect((await appeler(RESERVEE, jeton)).status).toBe(200);
      avancer(9 * 60_000);
      expect((await appeler(RESERVEE, jeton)).status).toBe(200);
      expect(auth.recues).toHaveLength(1);
      avancer(2 * 60_000);
      expect((await appeler(RESERVEE, jeton)).status).toBe(502);
    });

    it('des kid inconnus en rafale ne font pas appeler auth en rafale', async () => {
      await appeler(RESERVEE, await signer());
      for (let i = 0; i < 10; i += 1) {
        const jeton = await signer({ entete: { kid: `inconnu-${i}` } });
        expect((await appeler(RESERVEE, jeton)).status).toBe(401);
      }
      expect(auth.recues).toHaveLength(1);
    });

    it('une nouvelle clé d’auth est trouvée, au plus tard 30 s après la lecture', async () => {
      const ancien = await signer();
      await appeler(RESERVEE, ancien);
      repondreJwks = publier(cle2, cle1);
      avancer(31_000);
      const nouveau = await signer({ entete: { kid: 'cle-2' } }, cle2.privee);
      expect((await appeler(RESERVEE, nouveau)).status).toBe(200);
      expect((await appeler(RESERVEE, ancien)).status).toBe(200);
      expect(auth.recues).toHaveLength(2);
    });
  });
});
