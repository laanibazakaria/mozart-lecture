import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import {
  CONFIGURATION,
  demarrer,
  nouveauxDoubles,
  type Doubles,
} from './doubles.js';

const LIVRE = randomUUID();
const PROF = { id: randomUUID(), role: 'enseignant' };
const ETUDIANT = { id: randomUUID(), role: 'etudiant' };

const TEXTE = [
  'Page de titre, ignorée.',
  '',
  '## Le départ',
  'Le train quitte la gare.',
  '',
  '## Le retour',
  'Il revient le soir, fatigué.',
].join('\n');

describe('chapitres', () => {
  let app: NestExpressApplication;
  let doubles: Doubles;

  beforeEach(async () => {
    doubles = nouveauxDoubles();
    app = await demarrer(doubles);
  });

  afterEach(async () => {
    await app.close();
  });

  const importer = (
    contenu: Buffer | string | undefined,
    qui: { id: string; role: string } | null = PROF,
    livre = LIVRE,
  ) => {
    let appel = request(app.getHttpServer()).put(
      `/api/v1/livres/${livre}/contenu`,
    );
    if (qui) {
      appel = appel
        .set('x-utilisateur-id', qui.id)
        .set('x-utilisateur-role', qui.role);
    }
    return contenu === undefined
      ? appel
      : appel.attach('fichier', Buffer.from(contenu), {
          filename: 'livre.txt',
          contentType: 'text/plain',
        });
  };

  describe('PUT /api/v1/livres/{id}/contenu', () => {
    it('découpe, enregistre, publie contenu.importe et répond 202 Import', async () => {
      const rep = await importer(TEXTE).expect(202);
      expect(rep.body).toEqual({ livreId: LIVRE, nbChapitres: 2, nbMots: 10 });
      expect(doubles.publication.publies).toEqual([rep.body]);
      expect(doubles.chapitres.livres.get(LIVRE)?.[1]).toMatchObject({
        numero: 2,
        titre: 'Le retour',
        texte: 'Il revient le soir, fatigué.',
      });
    });

    it('sans jeton : 401 ; étudiant : 403, sans rien enregistrer', async () => {
      const sans = await importer(TEXTE, null).expect(401);
      expect(sans.type).toBe('application/problem+json');
      const etudiant = await importer(TEXTE, ETUDIANT).expect(403);
      expect(etudiant.body).toMatchObject({
        status: 403,
        title: 'Accès refusé',
      });
      expect(doubles.chapitres.livres.size).toBe(0);
      expect(doubles.publication.publies).toHaveLength(0);
    });

    it('identifiant de livre mal formé : 400', async () => {
      await importer(TEXTE, PROF, 'pas-un-uuid').expect(400);
    });

    it('sans fichier, ou sans formulaire multipart : 400', async () => {
      await importer(undefined).field('autre', 'x').expect(400);
      await importer(undefined).send({ fichier: TEXTE }).expect(400);
    });

    it('fichier sans texte : 400 ; texte non UTF-8 : 400', async () => {
      const vide = await importer('## Titre seul\n\n  \n').expect(400);
      expect(vide.body.detail).toBe('Le fichier ne contient aucun texte.');
      const latin1 = await importer(
        Buffer.from([0x63, 0x61, 0x66, 0xe9]),
      ).expect(400);
      expect(latin1.body.detail).toContain('UTF-8');
    });

    it('fichier trop gros : 413, au format Problem Details', async () => {
      const gros = Buffer.alloc(CONFIGURATION.TAILLE_MAX_FICHIER + 1, 'a');
      const rep = await importer(gros).expect(413);
      expect(rep.type).toBe('application/problem+json');
      expect(rep.body).toMatchObject({
        status: 413,
        instance: `/api/v1/livres/${LIVRE}/contenu`,
      });
    });

    it('un nouvel import remplace l’ancien', async () => {
      await importer(TEXTE).expect(202);
      const rep = await importer('Un texte sans chapitre.').expect(202);
      expect(rep.body).toEqual({ livreId: LIVRE, nbChapitres: 1, nbMots: 4 });
      const liste = await request(app.getHttpServer())
        .get(`/api/v1/livres/${LIVRE}/chapitres`)
        .expect(200);
      expect(liste.body).toEqual([
        { numero: 1, titre: 'Texte intégral', nbMots: 4 },
      ]);
    });

    it('Kafka injoignable : 503, et l’import peut être refait', async () => {
      doubles.publication.enPanne = true;
      const rep = await importer(TEXTE).expect(503);
      expect(rep.body.detail).toContain('Réessayez');
      doubles.publication.enPanne = false;
      await importer(TEXTE).expect(202);
      expect(doubles.publication.publies).toHaveLength(1);
    });

    it('reprend le x-request-id reçu', async () => {
      const rep = await importer(TEXTE)
        .set('x-request-id', 'essai-42')
        .expect(202);
      expect(rep.headers['x-request-id']).toBe('essai-42');
    });
  });

  describe('lecture', () => {
    beforeEach(async () => {
      await importer(TEXTE).expect(202);
    });

    it('liste les chapitres sans connexion, sans leur texte', async () => {
      const rep = await request(app.getHttpServer())
        .get(`/api/v1/livres/${LIVRE}/chapitres`)
        .expect(200);
      expect(rep.body).toEqual([
        { numero: 1, titre: 'Le départ', nbMots: 5 },
        { numero: 2, titre: 'Le retour', nbMots: 5 },
      ]);
    });

    it('livre inconnu : liste vide, 200', async () => {
      const rep = await request(app.getHttpServer())
        .get(`/api/v1/livres/${randomUUID()}/chapitres`)
        .expect(200);
      expect(rep.body).toEqual([]);
    });

    it('un étudiant connecté lit un chapitre : ChapitreTexte', async () => {
      const rep = await request(app.getHttpServer())
        .get(`/api/v1/livres/${LIVRE}/chapitres/2`)
        .set('x-utilisateur-id', ETUDIANT.id)
        .expect(200);
      expect(rep.body).toEqual({
        numero: 2,
        titre: 'Le retour',
        nbMots: 5,
        livreId: LIVRE,
        texte: 'Il revient le soir, fatigué.',
      });
    });

    it('lecture sans connexion : 401', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/livres/${LIVRE}/chapitres/1`)
        .expect(401);
    });

    it('chapitre inexistant ou numéro mal formé : 404', async () => {
      for (const numero of ['9', '0', 'abc', '1.5']) {
        const rep = await request(app.getHttpServer())
          .get(`/api/v1/livres/${LIVRE}/chapitres/${numero}`)
          .set('x-utilisateur-id', ETUDIANT.id)
          .expect(404);
        expect(rep.type).toBe('application/problem+json');
      }
    });

    it('route interne : lecture par traitement, sans identité', async () => {
      const rep = await request(app.getHttpServer())
        .get(`/internal/livres/${LIVRE}/chapitres/1`)
        .expect(200);
      expect(rep.body).toMatchObject({
        livreId: LIVRE,
        numero: 1,
        texte: 'Le train quitte la gare.',
      });
      await request(app.getHttpServer())
        .get(`/internal/livres/${LIVRE}/chapitres/3`)
        .expect(404);
    });
  });
});
