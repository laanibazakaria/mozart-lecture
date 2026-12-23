import { randomBytes, randomUUID } from 'node:crypto';
import {
  Agent,
  request as requeteHttp,
  type IncomingMessage,
  type OutgoingHttpHeaders,
  type ServerResponse,
} from 'node:http';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ROUTES, type NomService } from '../src/relais/routes.js';
import { demarrer, fauxService, type FauxService } from './doubles.js';

interface Reponse {
  statut: number;
  entetes: IncomingMessage['headers'];
  corps: Buffer;
}
type Repondre = (requete: IncomingMessage, reponse: ServerResponse) => unknown;

const NOMS: NomService[] = ['auth', 'catalogue', 'contenu', 'requetes'];
const IDENTITE = { id: randomUUID(), role: 'etudiant' } as const;
const FORGES = {
  'x-utilisateur-id': randomUUID(),
  'X-Utilisateur-Role': 'enseignant',
  'X-UTILISATEUR-NOM': 'Pirate',
  'x-utilisateur-autre': ['a', 'b'],
};

/** Promesse terminée de l'extérieur, pour ordonner client et service. */
function signal<T = void>() {
  let donner!: (valeur: T) => void;
  const promesse = new Promise<T>((ok) => {
    donner = ok;
  });
  return { promesse, donner };
}

async function lire(flux: IncomingMessage): Promise<Buffer> {
  const morceaux: Buffer[] = [];
  for await (const morceau of flux) morceaux.push(morceau as Buffer);
  return Buffer.concat(morceaux);
}

const repondreJson: Repondre = (requete, reponse) => {
  requete.resume();
  reponse.setHeader('content-type', 'application/json');
  reponse.end('{}');
};

describe('relais des routes du contrat', () => {
  let services: Record<NomService, FauxService>;
  let repondre: Repondre;
  /** Passerelle réelle : sans jeton valide, personne n'est reconnu. */
  let fermee: NestExpressApplication;
  /** Même passerelle, où un utilisateur est reconnu d'office : tout est relayé. */
  let ouverte: NestExpressApplication;

  beforeAll(async () => {
    const creer = () => fauxService((q, r) => void repondre(q, r));
    services = {
      auth: await creer(),
      catalogue: await creer(),
      contenu: await creer(),
      requetes: await creer(),
    };
    const variables = {
      AUTH_URL: services.auth.url,
      CATALOGUE_URL: services.catalogue.url,
      CONTENU_URL: services.contenu.url,
      REQUETES_URL: services.requetes.url,
    };
    fermee = await demarrer(variables);
    ouverte = await demarrer(variables, { identite: IDENTITE });
    await fermee.listen(0, '127.0.0.1');
    await ouverte.listen(0, '127.0.0.1');
  });

  beforeEach(() => {
    repondre = repondreJson;
    for (const nom of NOMS) services[nom].recues.length = 0;
  });

  afterAll(async () => {
    await fermee.close();
    await ouverte.close();
    for (const nom of NOMS) await services[nom].fermer();
  });

  /** Ouvre une requête sans normaliser son adresse, à la différence de fetch. */
  const ouvrir = (
    app: NestExpressApplication,
    methode: string,
    adresse: string,
    entetes: OutgoingHttpHeaders = {},
    agent: Agent | false = false,
  ) => {
    const { port } = app.getHttpServer().address() as { port: number };
    const requete = requeteHttp({
      host: '127.0.0.1',
      port,
      method: methode,
      path: adresse,
      headers: entetes,
      agent,
    });
    const reponse = new Promise<IncomingMessage>((ok, echec) => {
      requete.once('response', ok).once('error', echec);
    });
    return { requete, reponse };
  };

  const appeler = async (
    app: NestExpressApplication,
    methode: string,
    adresse: string,
    entetes?: OutgoingHttpHeaders,
    corps?: string | Buffer,
  ): Promise<Reponse> => {
    const { requete, reponse } = ouvrir(app, methode, adresse, entetes);
    requete.end(corps);
    const recue = await reponse;
    return {
      statut: recue.statusCode ?? 0,
      entetes: recue.headers,
      corps: await lire(recue),
    };
  };

  const recues = () =>
    NOMS.flatMap((nom) =>
      services[nom].recues.map((r) => `${nom} ${r.method} ${r.url}`),
    );

  const adresseDe = (chemin: string) =>
    chemin.replace('{numero}', '2').replace(/\{\w+\}/, randomUUID());

  describe('routage', () => {
    it.each(ROUTES.map((r) => [r.methode, r.chemin, r.service] as const))(
      '%s %s arrive à %s, intacte',
      async (methode, chemin, service) => {
        const adresse = `${adresseDe(chemin)}?q=L%27%C3%A9t%C3%A9+%2F..%2Finternal&page=2&q=b`;
        const corps = methode === 'GET' ? undefined : '{"essai":"é"}';
        let recu: Buffer | undefined;
        repondre = async (requete, reponse) => {
          recu = await lire(requete);
          reponse.writeHead(202, { location: '/api/v1/x', 'x-essai': service });
          reponse.end(`réponse de ${service}`);
        };
        const rep = await appeler(
          ouverte,
          methode,
          adresse,
          { 'idempotency-key': 'cle-1', 'content-type': 'application/json' },
          corps,
        );

        expect(recues()).toEqual([`${service} ${methode} ${adresse}`]);
        expect(recu?.toString()).toBe(corps ?? '');
        const [{ headers }] = services[service].recues;
        expect(headers['idempotency-key']).toBe('cle-1');
        expect(headers['content-type']).toBe('application/json');

        expect(rep.statut).toBe(202);
        expect(rep.entetes['x-essai']).toBe(service);
        expect(rep.entetes.location).toBe('/api/v1/x');
        expect(rep.corps.toString()).toBe(`réponse de ${service}`);
      },
    );

    it.each([400, 403, 404, 409, 413, 500])(
      'renvoie tel quel un %i du service',
      async (statut) => {
        const probleme = `{"type":"about:blank","status":${statut},"detail":"du service"}`;
        repondre = (requete, reponse) => {
          requete.resume();
          reponse
            .writeHead(statut, { 'content-type': 'application/problem+json' })
            .end(probleme);
        };
        const rep = await appeler(fermee, 'GET', '/api/v1/livres');
        expect(rep.statut).toBe(statut);
        expect(rep.entetes['content-type']).toBe('application/problem+json');
        expect(rep.corps.toString()).toBe(probleme);
      },
    );

    it('répond 502 en Problem Details si le service coupe la connexion', async () => {
      repondre = (_, reponse) => reponse.destroy();
      const rep = await appeler(fermee, 'GET', '/api/v1/livres?q=a');
      expect(rep.statut).toBe(502);
      expect(rep.entetes['content-type']).toMatch('application/problem+json');
      expect(JSON.parse(rep.corps.toString())).toMatchObject({
        status: 502,
        instance: '/api/v1/livres',
      });
    });
  });

  describe('en-têtes', () => {
    it.each(
      ROUTES.map((r) => [r.methode, r.chemin, r.service, r.acces] as const),
    )(
      '%s %s : aucun x-utilisateur-* du client n’arrive à %s',
      async (methode, chemin, service, acces) => {
        const rep = await appeler(ouverte, methode, adresseDe(chemin), FORGES);
        expect(rep.statut).toBe(200);
        // Seule arrive l'identité posée par la passerelle, sur les routes réservées.
        const recus = Object.entries(
          services[service].recues[0].headersDistinct,
        ).filter(([nom]) => nom.startsWith('x-utilisateur-'));
        expect(Object.fromEntries(recus)).toEqual(
          acces === 'public'
            ? {}
            : {
                'x-utilisateur-id': [IDENTITE.id],
                'x-utilisateur-role': [IDENTITE.role],
              },
        );
      },
    );

    it('les supprime aussi avec Expect: 100-continue et Connection: Upgrade', async () => {
      const corps = '{"a":1}';
      let recu = '';
      repondre = async (requete, reponse) => {
        recu = (await lire(requete)).toString();
        reponse.end('{}');
      };
      const { requete, reponse } = ouvrir(
        fermee,
        'POST',
        '/api/v1/auth/inscription',
        {
          ...FORGES,
          expect: '100-continue',
          connection: 'Upgrade, x-utilisateur-id',
          upgrade: 'websocket',
          'content-length': corps.length,
        },
      );
      requete.once('continue', () => requete.end(corps));
      requete.flushHeaders();
      expect((await reponse).statusCode).toBe(200);
      expect(recu).toBe(corps);
      const [{ headers }] = services.auth.recues;
      expect(Object.keys(headers).join()).not.toMatch(
        /x-utilisateur|expect|upgrade/,
      );
    });

    it('ne transmet pas le jeton', async () => {
      await appeler(ouverte, 'GET', '/api/v1/auth/moi', {
        authorization: 'Bearer secret',
      });
      expect(services.auth.recues[0].headers.authorization).toBeUndefined();
    });

    it('transmet au service le x-request-id de la réponse', async () => {
      repondre = (_, reponse) => {
        reponse.setHeader('x-request-id', 'autre-du-service');
        reponse.end();
      };
      const repris = await appeler(fermee, 'GET', '/api/v1/livres', {
        'x-request-id': 'suivi-7',
      });
      const cree = await appeler(fermee, 'GET', '/api/v1/livres', {
        'x-request-id': 'non valide',
      });
      const transmis = services.catalogue.recues.map(
        (r) => r.headers['x-request-id'],
      );
      expect(repris.entetes['x-request-id']).toBe('suivi-7');
      expect(cree.entetes['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
      expect(transmis).toEqual(['suivi-7', cree.entetes['x-request-id']]);
    });
  });

  describe('flux', () => {
    const IMPORT = `/api/v1/livres/${randomUUID()}/contenu`;

    it('transmet un fichier multipart de 2 Mo, octet pour octet', async () => {
      const frontiere = `----essai${randomUUID()}`;
      const fichier = randomBytes(2 * 1024 * 1024);
      const corps = Buffer.concat([
        Buffer.from(
          `--${frontiere}\r\nContent-Disposition: form-data; name="fichier"; filename="livre.txt"\r\n` +
            'Content-Type: text/plain\r\n\r\n',
        ),
        fichier,
        Buffer.from(`\r\n--${frontiere}--\r\n`),
      ]);
      const type = `multipart/form-data; boundary=${frontiere}`;
      let recu: Buffer = Buffer.alloc(0);
      repondre = async (requete, reponse) => {
        recu = await lire(requete);
        reponse.end('{}');
      };
      const rep = await appeler(
        ouverte,
        'PUT',
        IMPORT,
        { 'content-type': type, 'content-length': corps.length },
        corps,
      );
      expect(rep.statut).toBe(200);
      const [{ headers }] = services.contenu.recues;
      expect(headers['content-type']).toBe(type);
      expect(headers['content-length']).toBe(String(corps.length));
      expect(recu.length).toBe(corps.length);
      expect(recu.equals(corps)).toBe(true);
    });

    it('le service reçoit le début du corps avant que le client ait fini', async () => {
      const debutRecu = signal<string>();
      repondre = async (requete, reponse) => {
        requete.once('data', (d: Buffer) => debutRecu.donner(d.toString()));
        requete.once('end', () => reponse.end('{}'));
      };
      const { requete, reponse } = ouvrir(ouverte, 'PUT', IMPORT);
      requete.write('début');
      // Le client n'envoie la fin qu'après la réception du début par le service.
      expect(await debutRecu.promesse).toBe('début');
      requete.end('fin');
      expect((await reponse).statusCode).toBe(200);
    });

    it('le client reçoit le début de la réponse avant que le service ait fini', async () => {
      const debutLu = signal<void>();
      repondre = async (_, reponse) => {
        reponse.write('début');
        // Le service n'envoie la fin qu'après la lecture du début par le client.
        await debutLu.promesse;
        reponse.end('fin');
      };
      const { requete, reponse } = ouvrir(fermee, 'GET', '/api/v1/livres');
      requete.end();
      const morceaux: string[] = [];
      for await (const morceau of await reponse) {
        morceaux.push(String(morceau));
        debutLu.donner();
      }
      expect(morceaux).toEqual(['début', 'fin']);
    });

    // Connexion maintenue, comme celle de fetch : sans elle, Node.js coupe la connexion
    // dès la réponse, même sans passerelle.
    it('renvoie un 413 donné avant la fin de l’envoi', async () => {
      repondre = (_, reponse) => reponse.writeHead(413).end('trop gros');
      const agent = new Agent({ keepAlive: true });
      for (let essai = 0; essai < 10; essai += 1) {
        const { requete, reponse } = ouvrir(ouverte, 'PUT', IMPORT, {}, agent);
        requete.end(randomBytes(3 * 1024 * 1024));
        const recue = await reponse;
        expect(recue.statusCode).toBe(413);
        expect((await lire(recue)).toString()).toBe('trop gros');
      }
      agent.destroy();
    });

    it('sépare la connexion du client de celle du service', async () => {
      const ferme = await appeler(fermee, 'GET', '/api/v1/livres', {
        connection: 'close',
      });
      expect(services.catalogue.recues[0].headers.connection).toBe(
        'keep-alive',
      );
      expect(ferme.entetes.connection).toBe('close');
    });

    it('arrête le service quand le client abandonne', async () => {
      const arrete = signal<void>();
      repondre = (_, reponse) => {
        reponse.once('close', () => arrete.donner());
        reponse.write('début');
      };
      const { requete, reponse } = ouvrir(fermee, 'GET', '/api/v1/livres');
      requete.end();
      const recue = await reponse;
      recue.on('error', () => undefined).destroy();
      await arrete.promesse;
    });
  });

  describe('plages d’octets', () => {
    const AUDIO = randomBytes(10_000);
    const MEDIA = '/api/v1/medias/675a1f0c9b3e4a2d1c0b9a87';

    beforeEach(() => {
      repondre = ({ headers }, reponse) => {
        reponse.setHeader('accept-ranges', 'bytes');
        reponse.setHeader('content-type', 'audio/wav');
        const plage = /^bytes=(\d+)-(\d*)$/.exec(headers.range ?? '');
        if (!plage) return reponse.end(AUDIO);
        const debut = Number(plage[1]);
        const fin = Math.min(Number(plage[2] || Infinity), AUDIO.length - 1);
        if (debut > fin) {
          return reponse
            .writeHead(416, { 'content-range': `bytes */${AUDIO.length}` })
            .end();
        }
        return reponse
          .writeHead(206, {
            'content-range': `bytes ${debut}-${fin}/${AUDIO.length}`,
            'content-length': fin - debut + 1,
          })
          .end(AUDIO.subarray(debut, fin + 1));
      };
    });

    it('sans Range : 200 et le fichier entier', async () => {
      const rep = await appeler(ouverte, 'GET', MEDIA);
      expect(rep.statut).toBe(200);
      expect(rep.entetes['accept-ranges']).toBe('bytes');
      expect(rep.entetes['content-type']).toBe('audio/wav');
      expect(rep.corps.equals(AUDIO)).toBe(true);
    });

    it('plage valide : 206, Content-Range et les octets demandés', async () => {
      const rep = await appeler(ouverte, 'GET', MEDIA, {
        range: 'bytes=100-299',
      });
      expect(services.contenu.recues[0].headers.range).toBe('bytes=100-299');
      expect(rep.statut).toBe(206);
      expect(rep.entetes['content-range']).toBe('bytes 100-299/10000');
      expect(rep.entetes['content-length']).toBe('200');
      expect(rep.entetes['accept-ranges']).toBe('bytes');
      expect(rep.corps.equals(AUDIO.subarray(100, 300))).toBe(true);
    });

    it('plage impossible : 416 et Content-Range', async () => {
      const rep = await appeler(ouverte, 'GET', MEDIA, {
        range: 'bytes=20000-',
      });
      expect(rep.statut).toBe(416);
      expect(rep.entetes['content-range']).toBe('bytes */10000');
      expect(rep.entetes['accept-ranges']).toBe('bytes');
    });
  });

  describe('adresses piégées', () => {
    const ID = randomUUID();
    const PIEGES = [
      // Vers les routes internes
      '/internal/resultats',
      `/internal/livres/${ID}/chapitres/1`,
      '/INTERNAL/resultats',
      '//internal/resultats',
      '/./internal/resultats',
      '/%69nternal/resultats',
      '/.well-known/jwks.json',
      '/%2ewell-known/jwks.json',
      '/api/v1/../../internal/resultats',
      '/api/v1/livres/../../../internal/resultats',
      '/api/v1/livres/%2e%2e/%2e%2e/%2e%2e/internal/resultats',
      '/api/v1/livres/..%2f..%2f..%2finternal%2fresultats',
      '/api/v1/livres/%2E%2E%2F%2E%2E%2F%2E%2E%2Finternal',
      '/api/v1/livres/%252e%252e%252finternal',
      '/api/v1/livres/..;/..;/..;/internal/resultats',
      '/api/v1/livres/..\\..\\..\\internal',
      '/api/v1/livres/..%5c..%5c..%5cinternal',
      `/api/v1/livres/${ID}/chapitres/../../../../../internal/resultats`,
      `/api/v1/livres/${ID}/chapitres/..%2f..%2f..%2finternal`,
      '/api/v1/medias/../../../internal/resultats',
      '/api/v1/livres#/../../../internal/resultats',
      'http://contenu:3103/internal/resultats',
      'http://auth:3101/api/v1/livres',
      // Vers une route réservée
      '/api/v1/auth/MOI',
      '/API/V1/auth/moi',
      '/api/v1/auth/moi/',
      '/api/v1/auth//moi',
      '//api/v1/auth/moi',
      '/api/v1/./auth/moi',
      '/api/v1/auth/%6doi',
      '/api/v1/auth%2fmoi',
      '/api/v1/livres/../auth/moi',
      '/api/v1/livres/..%2fauth%2fmoi',
      '/api/v1/livres/%2e%2e/requetes',
      `/api/v1/livres/${ID}/chapitres/`,
      `/api/v1/livres/${ID}/chapitres/1%00`,
      `/api/v1/livres/${ID}%2fchapitres%2f1`,
      `/api/v1/livres/${ID}/chapitres//1`,
      // Identifiants vides ou douteux
      '/api/v1/livres/',
      '/api/v1/livres/..',
      '/api/v1/livres/.',
      '/api/v1/livres/%20',
      '/api/v1/livres/%E0%A4%A',
      '/',
    ];

    // Le pire des cas : un utilisateur est reconnu, aucun 401 ne protège la route.
    it.each(PIEGES)('%s : 404, aucun service contacté', async (piege) => {
      for (const methode of ['GET', 'POST', 'PUT']) {
        const rep = await appeler(ouverte, methode, piege);
        expect(rep.statut).toBe(404);
        expect(rep.entetes['content-type']).toMatch('application/problem+json');
        expect(rep.entetes['x-request-id']).toBeDefined();
      }
      expect(recues()).toEqual([]);
    });

    it('un piège dans les paramètres reste un paramètre', async () => {
      const adresse = '/api/v1/livres?q=/../../internal/resultats?a#b';
      await appeler(fermee, 'GET', adresse);
      expect(recues()).toEqual([`catalogue GET ${adresse}`]);
    });

    it.each(['HEAD', 'DELETE', 'PATCH', 'OPTIONS', 'TRACE'])(
      '%s n’est au contrat d’aucune route : 404',
      async (methode) => {
        const rep = await appeler(ouverte, methode, '/api/v1/livres');
        expect(rep.statut).toBe(404);
        expect(recues()).toEqual([]);
      },
    );
  });

  describe('accès sans jeton valide', () => {
    const cas = (acces: string) =>
      ROUTES.filter((r) => r.acces === acces).map(
        (r) => [r.methode, r.chemin] as const,
      );

    it.each(cas('connecte'))(
      '%s %s : 401, même avec un jeton ou une identité forgée',
      async (methode, chemin) => {
        const adresse = adresseDe(chemin);
        for (const entetes of [
          {},
          { authorization: 'Bearer a.b.c' },
          { ...FORGES },
        ]) {
          const rep = await appeler(fermee, methode, adresse, entetes);
          expect(rep.statut).toBe(401);
          expect(rep.entetes['www-authenticate']).toBe('Bearer');
          expect(rep.entetes['content-type']).toMatch(
            'application/problem+json',
          );
          expect(rep.entetes['x-request-id']).toBeDefined();
          expect(JSON.parse(rep.corps.toString())).toEqual({
            type: 'about:blank',
            title: 'Authentification requise',
            status: 401,
            detail: 'Jeton absent, invalide ou expiré.',
            instance: adresse,
          });
        }
        expect(recues()).toEqual([]);
      },
    );

    it.each(cas('public'))('%s %s : relayée sans jeton', async (m, chemin) => {
      const rep = await appeler(fermee, m, adresseDe(chemin));
      expect(rep.statut).toBe(200);
      expect(recues()).toHaveLength(1);
    });
  });
});
