import {
  createServer,
  type AddressInfo,
  type Server,
  type Socket,
} from 'node:net';
import type { Pool } from 'pg';
import { DataSource } from 'typeorm';
import { optionsBase } from '../base-de-donnees.js';

/** Message du protocole de PostgreSQL : type, longueur, contenu. */
const message = (type: string, contenu: Buffer | string = ''): Buffer => {
  const corps = Buffer.from(contenu);
  const longueur = Buffer.alloc(4);
  longueur.writeInt32BE(corps.length + 4);
  return Buffer.concat([Buffer.from(type), longueur, corps]);
};
const PRET = message('Z', 'I');
const ACCEPTE = Buffer.concat([message('R', Buffer.alloc(4)), PRET]);

describe('ClientBorne', () => {
  let serveur: Server;
  let base: DataSource;
  let reserve: Pool;
  let connexions: { prise: Socket; recu: string }[];

  /** Faux PostgreSQL : répond à tout, puis se fige dès qu'il reçoit « INSERT ». */
  beforeEach(async () => {
    connexions = [];
    serveur = createServer((prise) => {
      const connexion = { prise, recu: '' };
      connexions.push(connexion);
      prise.on('error', () => {});
      prise.once('data', () => {
        prise.write(ACCEPTE);
        prise.on('data', (morceau) => {
          connexion.recu += morceau.toString('latin1');
          if (!connexion.recu.includes('INSERT'))
            prise.write(Buffer.concat([message('C', 'OK\0'), PRET]));
        });
      });
    });
    await new Promise<void>((suite) => {
      serveur.listen(0, '127.0.0.1', suite);
    });
    const options = optionsBase({
      PGHOST: '127.0.0.1',
      PGPORT: (serveur.address() as AddressInfo).port,
      PGDATABASE: 'essai',
      PGUSER: 'essai',
      PGPASSWORD: 'essai',
    });
    base = new DataSource({
      ...options,
      extra: { ...options.extra, query_timeout: 100 },
    });
    // Sans initialize(), qui lirait la version et jouerait les migrations.
    const pilote = base.driver as unknown as {
      master: unknown;
      createPool(o: unknown, c: unknown): Promise<Pool>;
    };
    reserve = await pilote.createPool(base.options, {
      host: options.host,
      port: options.port,
      username: options.username,
      password: options.password,
      database: options.database,
    });
    pilote.master = reserve;
  });

  afterEach(async () => {
    await reserve.end();
    for (const { prise } of connexions) prise.destroy();
    serveur.close();
  });

  it('ne réutilise pas une connexion figée en pleine transaction', async () => {
    await expect(base.transaction((m) => m.query('INSERT'))).rejects.toThrow(
      'Query read timeout',
    );
    const [figee] = connexions;
    expect(figee.recu).toContain('START TRANSACTION');
    await vi.waitFor(() => expect(figee.prise.destroyed).toBe(true));

    await base.query('SELECT 1');
    expect(connexions).toHaveLength(2);
    expect(connexions[1].recu).toContain('SELECT 1');
    expect(connexions[1].recu).not.toContain('TRANSACTION');
  });

  it('garde une connexion dont les requêtes répondent', async () => {
    await base.query('SELECT 1');
    await base.query('SELECT 2');
    expect(connexions).toHaveLength(1);
  });
});
