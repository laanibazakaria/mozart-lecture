import type { NestExpressApplication } from '@nestjs/platform-express';
import {
  createLocalJWKSet,
  decodeProtectedHeader,
  errors,
  jwtVerify,
  type JSONWebKeySet,
} from 'jose';
import request from 'supertest';
import type { Session } from '../src/contrats/session.js';
import { demarrer, TableCles, TableUtilisateurs } from './doubles.js';

const ADA = {
  email: 'ada@mozart.local',
  motDePasse: 'mot-de-passe-ada',
  nom: 'Ada',
};
const ATTENDU = {
  algorithms: ['RS256' as const],
  issuer: 'mozart-auth',
  audience: 'mozart',
};

describe('jetons', () => {
  let app: NestExpressApplication;
  let utilisateurs: TableUtilisateurs;
  let cles: TableCles;

  beforeAll(async () => {
    utilisateurs = new TableUtilisateurs();
    cles = new TableCles();
    app = await demarrer(utilisateurs, cles);
    await request(app.getHttpServer())
      .post('/api/v1/auth/inscription')
      .send(ADA)
      .expect(201);
  });

  afterAll(async () => {
    await app.close();
  });

  const connecter = (corps: object) =>
    request(app.getHttpServer()).post('/api/v1/auth/connexion').send(corps);
  const session = async () => {
    const { email, motDePasse } = ADA;
    const rep = await connecter({ email, motDePasse }).expect(200);
    return rep.body as Session;
  };
  const lireJwks = async (service = app) => {
    const rep = await request(service.getHttpServer())
      .get('/.well-known/jwks.json')
      .expect(200);
    return rep.body as JSONWebKeySet;
  };

  it('connexion : 200 et la Session du contrat', async () => {
    const recue = await session();
    expect(recue).toEqual({
      jeton: expect.any(String),
      expireDans: 3600,
      utilisateur: {
        id: expect.any(String),
        email: ADA.email,
        nom: ADA.nom,
        role: 'etudiant',
      },
    });
  });

  it("accepte l'adresse en majuscules", async () => {
    await connecter({
      email: ADA.email.toUpperCase(),
      motDePasse: ADA.motDePasse,
    }).expect(200);
  });

  it('même 401 pour une adresse inconnue et un mauvais mot de passe', async () => {
    const inconnue = await connecter({
      email: 'personne@mozart.local',
      motDePasse: ADA.motDePasse,
    }).expect(401);
    const mauvais = await connecter({
      email: ADA.email,
      motDePasse: 'x',
    }).expect(401);
    expect(inconnue.text).toBe(mauvais.text);
    expect(inconnue.type).toBe('application/problem+json');
  });

  it.each([
    ['sans mot de passe', { email: ADA.email }],
    ['avec un mot de passe vide', { email: ADA.email, motDePasse: '' }],
    ['avec une adresse mal formée', { email: 'ada', motDePasse: 'x' }],
    ['avec un champ inconnu', { ...ADA }],
  ])('refuse une connexion %s : 400', async (_, corps) => {
    await connecter(corps).expect(400);
  });

  it('jeton conforme, vérifié par la clé publique du JWKS', async () => {
    const { jeton, utilisateur } = await session();
    const jwks = await lireJwks();
    const { payload, protectedHeader } = await jwtVerify(
      jeton,
      createLocalJWKSet(jwks),
      ATTENDU,
    );
    expect(protectedHeader).toEqual({
      alg: 'RS256',
      typ: 'JWT',
      kid: jwks.keys[0].kid,
    });
    expect(payload).toEqual({
      iss: 'mozart-auth',
      aud: 'mozart',
      sub: utilisateur.id,
      role: 'etudiant',
      nom: ADA.nom,
      iat: expect.any(Number),
      exp: (payload.iat ?? 0) + 3600,
    });
  });

  it("l'enseignant se connecte et son jeton porte son rôle", async () => {
    const rep = await connecter({
      email: 'prof@mozart.local',
      motDePasse: 'mot-de-passe-prof',
    }).expect(200);
    const { jeton, utilisateur } = rep.body as Session;
    const { payload } = await jwtVerify(
      jeton,
      createLocalJWKSet(await lireJwks()),
      ATTENDU,
    );
    expect(utilisateur.role).toBe('enseignant');
    expect(payload.role).toBe('enseignant');
  });

  it('un jeton modifié est refusé', async () => {
    const [entete, charge, signature] = (await session()).jeton.split('.');
    const contenu = JSON.parse(
      Buffer.from(charge, 'base64url').toString(),
    ) as object;
    const falsifiee = Buffer.from(
      JSON.stringify({ ...contenu, role: 'enseignant' }),
    ).toString('base64url');
    await expect(
      jwtVerify(
        `${entete}.${falsifiee}.${signature}`,
        createLocalJWKSet(await lireJwks()),
        ATTENDU,
      ),
    ).rejects.toBeInstanceOf(errors.JWSSignatureVerificationFailed);
  });

  it('le JWKS ne contient que des champs publics', async () => {
    const { keys } = await lireJwks();
    expect(keys).toHaveLength(1);
    expect(Object.keys(keys[0]).toSorted()).toEqual(
      ['alg', 'e', 'kid', 'kty', 'n', 'use'].toSorted(),
    );
  });

  it('garde la même clé après un redémarrage', async () => {
    const { jeton } = await session();
    const autre = await demarrer(utilisateurs, cles);
    const jwks = await lireJwks(autre);
    await autre.close();
    expect(cles.lignes).toHaveLength(1);
    expect(jwks).toEqual(await lireJwks());
    expect(decodeProtectedHeader(jeton).kid).toBe(jwks.keys[0].kid);
    await jwtVerify(jeton, createLocalJWKSet(jwks), ATTENDU);
  });
});
