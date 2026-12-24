import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { QueryFailedError } from 'typeorm';
import { demarrer, TableCles, TableUtilisateurs } from './doubles.js';

const compte = {
  email: 'ada@mozart.local',
  motDePasse: 'mot-de-passe-ada',
  nom: 'Ada',
};
const ID = '0b0e7a52-6d0f-4c58-9a0b-3d1f5b1c2a77';

describe('routes du contrat, base en panne', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const utilisateurs = new TableUtilisateurs();
    const cles = new TableCles();
    app = await demarrer(utilisateurs, cles);

    // La panne commence une fois le service démarré.
    const panne = async (): Promise<never> => {
      throw new QueryFailedError('SELECT', [], new Error('Query read timeout'));
    };
    utilisateurs.save = panne;
    utilisateurs.findOneBy = panne;
    cles.find = panne;
  });

  afterAll(async () => {
    await app.close();
  });

  it.each<[string, () => request.Test]>([
    [
      '/api/v1/auth/inscription',
      () =>
        request(app.getHttpServer())
          .post('/api/v1/auth/inscription')
          .send(compte),
    ],
    [
      '/api/v1/auth/connexion',
      () =>
        request(app.getHttpServer())
          .post('/api/v1/auth/connexion')
          .send({ email: compte.email, motDePasse: compte.motDePasse }),
    ],
    [
      '/api/v1/auth/moi',
      () =>
        request(app.getHttpServer())
          .get('/api/v1/auth/moi')
          .set('x-utilisateur-id', ID),
    ],
    [
      '/.well-known/jwks.json',
      () => request(app.getHttpServer()).get('/.well-known/jwks.json'),
    ],
  ])('%s répond 503 en Problem Details', async (chemin, envoyer) => {
    const rep = await envoyer().expect(503);
    expect(rep.type).toBe('application/problem+json');
    expect(JSON.parse(rep.text)).toEqual({
      type: 'about:blank',
      title: 'Service indisponible',
      status: 503,
      detail: 'Une dépendance du service ne répond pas.',
      instance: chemin,
    });
  });
});
