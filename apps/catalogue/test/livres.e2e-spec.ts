import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { configurerApplication } from '../src/application.js';
import { Livre } from '../src/livres/livre.entity.js';
import { LivresModule } from '../src/livres/livres.module.js';
import { LivresService } from '../src/livres/livres.service.js';

const LIVRES = '/api/v1/livres';
const ENSEIGNANT = {
  'x-utilisateur-id': randomUUID(),
  'x-utilisateur-role': 'enseignant',
};
const FICHE = { titre: 'Zadig', auteur: 'Voltaire', langue: 'fr' };

/** Table livres en mémoire. Les contraintes et la recherche se vérifient avec PostgreSQL. */
class TableLivres {
  readonly lignes: Livre[] = [];

  create(champs: Partial<Livre>): Livre {
    return Object.assign(new Livre(), champs);
  }

  async save(livre: Livre): Promise<Livre> {
    const date = new Date();
    Object.assign(livre, {
      id: randomUUID(),
      statut: 'brouillon',
      nbChapitres: 0,
      nbMots: 0,
      dernierEvenementId: null,
      creeLe: date,
      majLe: date,
    });
    this.lignes.push(livre);
    return livre;
  }

  async findOneBy({ id }: { id: string }): Promise<Livre | null> {
    return this.lignes.find((l) => l.id === id) ?? null;
  }
}

describe('routes des livres', () => {
  const table = new TableLivres();
  let app: NestExpressApplication;

  beforeAll(async () => {
    // forFeature a besoin d'une connexion ; seule la table en mémoire est utilisée ici.
    const module = await Test.createTestingModule({ imports: [LivresModule] })
      .overrideProvider(getRepositoryToken(Livre))
      .useValue(table)
      .compile();
    app = module.createNestApplication<NestExpressApplication>({
      logger: false,
    });
    configurerApplication(app);
    await app.init();
  });

  beforeEach(() => {
    table.lignes.length = 0;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const creer = (corps: object, entetes: Record<string, string> = ENSEIGNANT) =>
    http().post(LIVRES).set(entetes).send(corps);

  const verifierProbleme = (rep: request.Response, statut: number) => {
    expect(rep.status).toBe(statut);
    expect(rep.type).toBe('application/problem+json');
    return JSON.parse(rep.text) as { detail: string };
  };

  describe('création', () => {
    it('crée un brouillon, avec exactement les champs du contrat', async () => {
      const rep = await creer(FICHE);
      expect(rep.status).toBe(201);
      expect(rep.body).toEqual({
        ...FICHE,
        id: table.lignes[0].id,
        annee: null,
        resume: null,
        statut: 'brouillon',
        nbChapitres: 0,
        nbMots: 0,
        creeLe: expect.stringMatching(/^\d{4}-.+Z$/) as string,
        majLe: (rep.body as { creeLe: string }).creeLe,
      });
    });

    it('retire les espaces autour des textes et unifie les accents', async () => {
      const rep = await creer({
        ...FICHE,
        titre: '  E\u0301cole ',
        resume: ' Un\nrésumé ',
      });
      expect(rep.body).toMatchObject({
        titre: '\u00C9cole',
        resume: 'Un\nrésumé',
      });
    });

    it.each<[string, object]>([
      [
        'titre de 200 caractères hors du plan de base',
        { titre: '😀'.repeat(200) },
      ],
      ['annee la plus ancienne', { annee: -3000 }],
      ['annee la plus récente', { annee: 2100 }],
      ['annee et resume nuls', { annee: null, resume: null }],
      ['resume de 2 000 caractères', { resume: 'é'.repeat(2000) }],
    ])('accepte : %s', async (_, champs) => {
      const rep = await creer({ ...FICHE, ...champs });
      expect(rep.status).toBe(201);
      expect(rep.body).toMatchObject(champs);
    });

    it.each<[string, object]>([
      ['titre', { titre: undefined }],
      ['titre', { titre: ' \t' }],
      ['titre', { titre: 'x'.repeat(201) }],
      // Le sélecteur de variante compte pour la base : il compte ici aussi.
      ['titre', { titre: `${'x'.repeat(200)}\uFE0F` }],
      ['titre', { titre: 'a\u0000b' }],
      ['titre', { titre: ['Zadig'] }],
      ['titre', { titre: { a: 1 } }],
      ['auteur', { auteur: '' }],
      ['auteur', { auteur: 12 }],
      ['annee', { annee: -3001 }],
      ['annee', { annee: 2101 }],
      ['annee', { annee: 99999999999 }],
      ['annee', { annee: 1862.5 }],
      ['annee', { annee: '1862' }],
      ['langue', { langue: undefined }],
      ['langue', { langue: 'FR' }],
      ['langue', { langue: 'fra' }],
      ['langue', { langue: 'fr\n' }],
      ['langue', { langue: ['fr'] }],
      ['resume', { resume: '' }],
      ['resume', { resume: 'x'.repeat(2001) }],
      ['resume', { resume: 'a\u0000b' }],
      ['statut', { statut: 'disponible' }],
      ['id', { id: randomUUID() }],
      ['nbMots', { nbMots: 3 }],
    ])('refuse un « %s » invalide : 400 (%j)', async (champ, champs) => {
      const rep = await creer({ ...FICHE, ...champs });
      expect(verifierProbleme(rep, 400).detail).toContain(`« ${champ} »`);
      expect(table.lignes).toHaveLength(0);
    });

    it.each([
      ['liste', '[]'],
      ['liste de fiches', JSON.stringify([FICHE])],
      ['nul', 'null'],
      ['nombre', '3'],
      ['mal formé', '{"titre":'],
      ['vide', ''],
    ])('refuse un corps %s : 400', async (_, corps) => {
      const rep = await http()
        .post(LIVRES)
        .set(ENSEIGNANT)
        .type('json')
        .send(corps);
      verifierProbleme(rep, 400);
      expect(table.lignes).toHaveLength(0);
    });

    it.each<[string, Record<string, string>]>([
      ['aucune identité', {}],
      ['un rôle sans identifiant', { 'x-utilisateur-role': 'enseignant' }],
      [
        'un identifiant qui n’est pas un UUID',
        { ...ENSEIGNANT, 'x-utilisateur-id': '1' },
      ],
    ])('401 avec %s, avant de lire la fiche', async (_, entetes) => {
      const rep = await creer({ titre: 3 }, entetes);
      verifierProbleme(rep, 401);
      expect(rep.headers['www-authenticate']).toBe('Bearer');
      expect(table.lignes).toHaveLength(0);
    });

    it.each(['etudiant', '', 'ENSEIGNANT', 'admin'])(
      '403 avec le rôle « %s », avant de lire la fiche',
      async (role) => {
        const entetes = { ...ENSEIGNANT, 'x-utilisateur-role': role };
        verifierProbleme(await creer({ titre: 3 }, entetes), 403);
        verifierProbleme(await creer(FICHE, entetes), 403);
        expect(table.lignes).toHaveLength(0);
      },
    );
  });

  describe('fiche', () => {
    it('renvoie un brouillon, sans identité et sans champ interne', async () => {
      const { body } = (await creer(FICHE)) as { body: { id: string } };
      table.lignes[0].dernierEvenementId = randomUUID();
      const rep = await http().get(`${LIVRES}/${body.id}`).expect(200);
      expect(rep.body).toEqual(body);
      expect(rep.text).not.toMatch(/evenement/i);
    });

    it.each([randomUUID(), '1', 'null', `${randomUUID()}x`, '%00', '%E0'])(
      'répond 404 pour « %s »',
      async (id) => {
        verifierProbleme(await http().get(`${LIVRES}/${id}`), 404);
      },
    );
  });

  describe('liste', () => {
    const espionner = () =>
      vi
        .spyOn(app.get(LivresService), 'lister')
        .mockResolvedValue({ elements: [], total: 0, page: 1, taille: 20 });

    it.each([
      ['', { page: 1, taille: 20 }],
      ['?page=2&taille=100', { page: 2, taille: 100 }],
      ['?page=100000&taille=1', { page: 100_000, taille: 1 }],
      ['?q=%20Hugo%20&langue=fr', { q: 'Hugo', langue: 'fr' }],
      ['?q=E%CC%81', { q: '\u00C9' }],
      ['?q=100%25_%5C', { q: '100%_\\' }],
      ['?q=&langue=', { q: undefined, langue: undefined }],
      // class-transformer écarte ces deux noms, par sécurité, avant la validation.
      ['?__proto__=1&constructor=1', { page: 1, taille: 20 }],
    ])('comprend « %s »', async (adresse, criteres) => {
      const lister = espionner();
      const rep = await http()
        .get(LIVRES + adresse)
        .expect(200);
      expect(rep.body).toEqual({ elements: [], total: 0, page: 1, taille: 20 });
      expect(lister.mock.calls[0][0]).toMatchObject(criteres);
    });

    it.each([
      'page=0',
      'page=-1',
      'page=abc',
      'page=1.5',
      'page=1e2',
      'page=',
      'page=100001',
      'page=1&page=2',
      'taille=0',
      'taille=101',
      'taille=500',
      'taille=99999999999999999999',
      'q=a&q=b',
      `q=${'x'.repeat(201)}`,
      'q=a%00b',
      'q[]=a',
      'q[a]=b',
      'langue=FR',
      'langue=fra',
      'langue=fr&langue=en',
      'inconnu=1',
      'statut=brouillon',
    ])('refuse « %s » : 400, sans lire la base', async (parametres) => {
      const lister = espionner();
      verifierProbleme(await http().get(`${LIVRES}?${parametres}`), 400);
      expect(lister).not.toHaveBeenCalled();
    });
  });
});
