import { randomUUID } from 'node:crypto';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { verify } from 'argon2';
import request from 'supertest';
import { QueryFailedError } from 'typeorm';
import { configurerApplication } from '../src/application.js';
import { Utilisateur } from '../src/utilisateurs/utilisateur.entity.js';
import { UtilisateursModule } from '../src/utilisateurs/utilisateurs.module.js';

const ENSEIGNANT = {
  ENSEIGNANT_EMAIL: 'Prof@Mozart.local',
  ENSEIGNANT_MOT_DE_PASSE: 'mot-de-passe-prof',
};
const ADA = {
  email: 'Ada@Mozart.local',
  motDePasse: 'mot-de-passe-ada',
  nom: '  Ada Lovelace ',
};

@Global()
@Module({
  providers: [
    {
      provide: ConfigService,
      useValue: {
        get: (nom: keyof typeof ENSEIGNANT) => ENSEIGNANT[nom],
      },
    },
  ],
  exports: [ConfigService],
})
class ConfigEssai {}

/** Table utilisateurs en mémoire, avec la contrainte d'unicité de la vraie. */
class TableEnMemoire {
  readonly lignes: Utilisateur[] = [];

  create(champs: Partial<Utilisateur>): Utilisateur {
    return Object.assign(new Utilisateur(), champs);
  }

  async save(u: Utilisateur): Promise<Utilisateur> {
    if (this.lignes.some((l) => l.email === u.email)) {
      const cause = Object.assign(new Error('duplicate key'), {
        code: '23505',
        constraint: 'uq_utilisateurs_email',
      });
      throw new QueryFailedError('INSERT', [], cause);
    }
    const ligne = Object.assign(u, { id: randomUUID(), creeLe: new Date() });
    this.lignes.push(ligne);
    return ligne;
  }

  async findOneBy(critere: Partial<Utilisateur>): Promise<Utilisateur | null> {
    const [[cle, valeur]] = Object.entries(critere);
    return (
      this.lignes.find((l) => l[cle as keyof Utilisateur] === valeur) ?? null
    );
  }
}

async function demarrer(
  table: TableEnMemoire,
): Promise<NestExpressApplication> {
  const module = await Test.createTestingModule({
    imports: [ConfigEssai, UtilisateursModule],
  })
    .overrideProvider(getRepositoryToken(Utilisateur))
    .useValue(table)
    .compile();
  const app = module.createNestApplication<NestExpressApplication>({
    logger: false,
  });
  configurerApplication(app);
  return app.init();
}

describe('comptes', () => {
  let app: NestExpressApplication;
  let table: TableEnMemoire;

  beforeEach(async () => {
    table = new TableEnMemoire();
    app = await demarrer(table);
  });

  afterEach(async () => {
    await app.close();
  });

  const inscrire = (corps: object) =>
    request(app.getHttpServer()).post('/api/v1/auth/inscription').send(corps);
  const moi = (id?: string) => {
    const appel = request(app.getHttpServer()).get('/api/v1/auth/moi');
    return id === undefined ? appel : appel.set('x-utilisateur-id', id);
  };

  it('inscrit un étudiant : 201, adresse en minuscules, sans secret', async () => {
    const rep = await inscrire(ADA).expect(201);
    expect(rep.body).toEqual({
      id: expect.any(String),
      email: 'ada@mozart.local',
      nom: 'Ada Lovelace',
      role: 'etudiant',
    });
  });

  it('range une empreinte argon2id, pas le mot de passe', async () => {
    await inscrire(ADA).expect(201);
    const empreinte = table.lignes.at(-1)?.empreinteMotDePasse ?? '';
    expect(empreinte.startsWith('$argon2id$')).toBe(true);
    expect(await verify(empreinte, ADA.motDePasse)).toBe(true);
  });

  it('refuse une adresse déjà prise, quelle que soit la casse : 409', async () => {
    await inscrire(ADA).expect(201);
    const rep = await inscrire({ ...ADA, email: 'ADA@MOZART.LOCAL' });
    expect(rep.status).toBe(409);
    expect(rep.type).toBe('application/problem+json');
  });

  it('deux inscriptions simultanées donnent 201 et 409', async () => {
    const reps = await Promise.all([inscrire(ADA), inscrire(ADA)]);
    expect(reps.map((r) => r.status).toSorted((a, b) => a - b)).toEqual([
      201, 409,
    ]);
  });

  it.each([
    ['email absent', { email: undefined }, 'email'],
    ['email sans domaine', { email: 'ada@mozart' }, 'email'],
    ['email trop long', { email: `${'a'.repeat(250)}@b.fr` }, 'email'],
    ['mot de passe de 7 caractères', { motDePasse: '1234567' }, 'motDePasse'],
    ['mot de passe trop long', { motDePasse: 'a'.repeat(129) }, 'motDePasse'],
    ['mot de passe numérique', { motDePasse: 12345678 }, 'motDePasse'],
    ['nom blanc', { nom: '   ' }, 'nom'],
    ['nom trop long', { nom: 'a'.repeat(101) }, 'nom'],
    ['caractère nul dans le nom', { nom: 'Ada\u0000' }, 'nom'],
    ['rôle choisi par le client', { role: 'enseignant' }, 'role'],
  ])('refuse %s : 400', async (_, champs, champFautif) => {
    const rep = await inscrire({ ...ADA, ...champs }).expect(400);
    const { detail } = JSON.parse(rep.text) as { detail: string };
    expect(detail.match(/« \w+ »/g)).toEqual([`« ${champFautif} »`]);
    expect(table.lignes).toHaveLength(1); // seulement l'enseignant
  });

  it('refuse un corps absent : 400', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/inscription')
      .expect(400);
  });

  it("moi renvoie l'utilisateur de x-utilisateur-id : 200, sans secret", async () => {
    const { body: inscrit } = await inscrire(ADA).expect(201);
    const rep = await moi((inscrit as { id: string }).id).expect(200);
    expect(rep.body).toEqual(inscrit);
  });

  it.each([
    ['absent', undefined],
    ['mal formé', "1' OR '1'='1"],
    ['inconnu', randomUUID()],
  ])('moi avec un en-tête %s : 401', async (_, id) => {
    const rep = await moi(id).expect(401);
    expect(rep.type).toBe('application/problem+json');
    expect(rep.headers['www-authenticate']).toBe('Bearer');
  });

  it('crée le compte enseignant une seule fois, sans le modifier ensuite', async () => {
    expect(table.lignes).toHaveLength(1);
    expect(table.lignes[0]).toMatchObject({
      email: 'prof@mozart.local',
      role: 'enseignant',
    });
    const empreinte = table.lignes[0].empreinteMotDePasse;

    const autre = await demarrer(table);
    await autre.close();
    expect(table.lignes).toHaveLength(1);
    expect(table.lignes[0].empreinteMotDePasse).toBe(empreinte);
  });

  it("ne promeut pas un étudiant qui a l'adresse de l'enseignant", async () => {
    table.lignes[0].role = 'etudiant';
    const autre = await demarrer(table);
    await autre.close();
    expect(table.lignes.map((l) => l.role)).toEqual(['etudiant']);
  });
});
