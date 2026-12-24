import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { mongo } from 'mongoose';
import request from 'supertest';
import { demarrer, nouveauxDoubles, type Doubles } from './doubles.js';

const ETUDIANT = randomUUID();

/** Petit WAV valide : en-tête RIFF/WAVE, puis des octets numérotés 0, 1, 2… */
function wav(taille = 1000): Buffer {
  const octets = Buffer.alloc(taille);
  for (let i = 0; i < taille; i++) octets[i] = i % 256;
  octets.write('RIFF', 0, 'ascii');
  octets.writeUInt32LE(taille - 8, 4);
  octets.write('WAVE', 8, 'ascii');
  return octets;
}

describe('résultats et médias', () => {
  let app: NestExpressApplication;
  let doubles: Doubles;

  beforeEach(async () => {
    doubles = nouveauxDoubles();
    app = await demarrer(doubles);
  });

  afterEach(async () => {
    await app.close();
  });

  const resume = (champs: object = {}) =>
    request(app.getHttpServer())
      .post('/internal/resultats')
      .send({
        requeteId: REQUETE,
        livreId: LIVRE,
        chapitre: 2,
        type: 'RESUME',
        texte: 'Une phrase choisie.',
        ...champs,
      });

  const audio = (fichier: Buffer | null = wav(), requeteId = REQUETE) => {
    const appel = request(app.getHttpServer())
      .post('/internal/resultats/audio')
      .field('requeteId', requeteId)
      .field('livreId', LIVRE)
      .field('chapitre', '1')
      .field('type', 'AUDIO');
    return fichier
      ? appel.attach('fichier', fichier, {
          filename: 'a.wav',
          contentType: 'audio/wav',
        })
      : appel;
  };

  const lire = (chemin: string) =>
    request(app.getHttpServer()).get(chemin).set('x-utilisateur-id', ETUDIANT);

  let REQUETE: string;
  let LIVRE: string;
  beforeEach(() => {
    REQUETE = randomUUID();
    LIVRE = randomUUID();
  });

  describe('POST /internal/resultats (résumé)', () => {
    it('crée le résultat : 201 { resultatId }', async () => {
      const rep = await resume().expect(201);
      expect(rep.body).toEqual({
        resultatId: expect.stringMatching(/^[0-9a-f]{24}$/),
      });
    });

    it('est idempotent sur requeteId : 200 et le même résultat', async () => {
      const premier = await resume().expect(201);
      const second = await resume({ texte: 'Un autre texte.' }).expect(200);
      expect(second.body).toEqual(premier.body);
      expect(doubles.resultats.lignes).toHaveLength(1);
    });

    it('course entre deux messages identiques : 200, un seul résultat', async () => {
      doubles.resultats.devancer = {
        requeteId: REQUETE,
        livreId: LIVRE,
        chapitre: 2,
        type: 'RESUME',
        texte: 'Le premier arrivé.',
      };
      const rep = await resume().expect(200);
      expect(doubles.resultats.lignes).toHaveLength(1);
      expect(rep.body.resultatId).toBe(doubles.resultats.lignes[0].id);
    });

    it('une demande déjà traitée est relue, sans nouvelle écriture', async () => {
      await resume().expect(201);
      const inserer = vi.spyOn(doubles.resultats, 'inserer');
      await resume().expect(200);
      expect(inserer).not.toHaveBeenCalled();
    });

    it('la même demande écrite en majuscules : 200 et le même résultat', async () => {
      const premier = await resume().expect(201);
      const second = await resume({
        requeteId: REQUETE.toUpperCase(),
        livreId: LIVRE.toUpperCase(),
      }).expect(200);
      expect(second.body).toEqual(premier.body);
      expect(doubles.resultats.lignes).toHaveLength(1);
      expect(doubles.resultats.lignes[0]).toMatchObject({
        requeteId: REQUETE,
        livreId: LIVRE,
      });
    });

    it('MongoDB ne répond pas : 503 Problem Details', async () => {
      doubles.resultats.trouverParRequete = () =>
        Promise.reject(new mongo.MongoNetworkError('connection closed'));
      const rep = await resume().expect(503);
      expect(rep.headers['content-type']).toContain('application/problem+json');
      expect(rep.body).toMatchObject({
        status: 503,
        detail: 'Une dépendance du service ne répond pas.',
      });
    });

    it('corps invalide : 400 Problem Details', async () => {
      for (const champs of [
        { requeteId: 'x' },
        { chapitre: 0 },
        { type: 'AUDIO' },
        { texte: '' },
        { inconnu: 1 },
      ]) {
        const rep = await resume(champs).expect(400);
        expect(rep.type).toBe('application/problem+json');
      }
    });

    it('le résultat se lit ensuite par GET /api/v1/resultats/{id}', async () => {
      const { body } = await resume().expect(201);
      const rep = await lire(`/api/v1/resultats/${body.resultatId}`).expect(
        200,
      );
      expect(rep.body).toEqual({
        id: body.resultatId,
        requeteId: REQUETE,
        livreId: LIVRE,
        chapitre: 2,
        type: 'RESUME',
        texte: 'Une phrase choisie.',
        creeLe: expect.any(String),
      });
    });
  });

  describe('GET /api/v1/resultats/{id}', () => {
    it('sans connexion : 401 ; inconnu ou mal formé : 404', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/resultats/675a1f0c9b3e4a2d1c0b9a87')
        .expect(401);
      await lire('/api/v1/resultats/675a1f0c9b3e4a2d1c0b9a87').expect(404);
      await lire('/api/v1/resultats/pas-un-id').expect(404);
    });
  });

  describe('POST /internal/resultats/audio', () => {
    it('range le WAV dans le seau et crée le résultat : 201 { resultatId, mediaId }', async () => {
      const rep = await audio().expect(201);
      expect(rep.body).toEqual({
        resultatId: expect.stringMatching(/^[0-9a-f]{24}$/),
        mediaId: expect.stringMatching(/^[0-9a-f]{24}$/),
      });
      expect(doubles.audios.fichiers.get(rep.body.mediaId)?.meta).toEqual({
        requeteId: REQUETE,
        livreId: LIVRE,
        chapitre: 1,
      });
      const resultat = await lire(
        `/api/v1/resultats/${rep.body.resultatId}`,
      ).expect(200);
      expect(resultat.body).toMatchObject({
        type: 'AUDIO',
        mediaId: rep.body.mediaId,
      });
      expect(resultat.body).not.toHaveProperty('texte');
    });

    it('idempotent : 200, sans ranger un second fichier', async () => {
      const premier = await audio().expect(201);
      const second = await audio().expect(200);
      expect(second.body).toEqual(premier.body);
      expect(doubles.audios.fichiers.size).toBe(1);
    });

    it('course perdue : le fichier rangé en trop est supprimé', async () => {
      doubles.resultats.devancer = {
        requeteId: REQUETE,
        livreId: LIVRE,
        chapitre: 1,
        type: 'AUDIO',
      };
      await audio().expect(200);
      expect(doubles.audios.fichiers.size).toBe(0);
      expect(doubles.audios.supprimes).toHaveLength(1);
    });

    it('sans fichier, ou fichier qui n’est pas un WAV : 400', async () => {
      await audio(null).expect(400);
      await audio(Buffer.from('ceci est du texte, pas un WAV')).expect(400);
      expect(doubles.audios.fichiers.size).toBe(0);
    });

    it('fichier trop gros : 413', async () => {
      await audio(wav(1024 * 1024 + 1)).expect(413);
    });
  });

  describe('GET /api/v1/medias/{id}', () => {
    let mediaId: string;
    const T = 1000;
    beforeEach(async () => {
      mediaId = (await audio(wav(T)).expect(201)).body.mediaId;
    });

    const octets = (rep: request.Response): Buffer => rep.body as Buffer;
    const brut = (appel: request.Test) =>
      appel.buffer(true).parse((res, fin) => {
        const morceaux: Buffer[] = [];
        res.on('data', (m: Buffer) => morceaux.push(m));
        res.on('end', () => fin(null, Buffer.concat(morceaux)));
      });

    it('sans plage : 200, le fichier entier, Accept-Ranges', async () => {
      const rep = await brut(lire(`/api/v1/medias/${mediaId}`)).expect(200);
      expect(rep.headers['content-type']).toBe('audio/wav');
      expect(rep.headers['accept-ranges']).toBe('bytes');
      expect(rep.headers['content-length']).toBe(String(T));
      expect(octets(rep).equals(wav(T))).toBe(true);
    });

    it('avec une plage : 206, Content-Range et les bons octets', async () => {
      const rep = await brut(
        lire(`/api/v1/medias/${mediaId}`).set('range', 'bytes=100-199'),
      ).expect(206);
      expect(rep.headers['content-range']).toBe(`bytes 100-199/${T}`);
      expect(rep.headers['content-length']).toBe('100');
      expect(octets(rep).equals(wav(T).subarray(100, 200))).toBe(true);
    });

    it('les n derniers octets : 206', async () => {
      const rep = await brut(
        lire(`/api/v1/medias/${mediaId}`).set('range', 'bytes=-10'),
      ).expect(206);
      expect(rep.headers['content-range']).toBe(`bytes 990-999/${T}`);
      expect(octets(rep)).toHaveLength(10);
    });

    it('plage impossible : 416, Content-Range bytes */taille, Problem Details', async () => {
      const rep = await lire(`/api/v1/medias/${mediaId}`)
        .set('range', `bytes=${T}-`)
        .expect(416);
      expect(rep.headers['content-range']).toBe(`bytes */${T}`);
      expect(rep.type).toBe('application/problem+json');
    });

    it('sans connexion : 401 ; inconnu ou mal formé : 404', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/medias/${mediaId}`)
        .expect(401);
      await lire('/api/v1/medias/675a1f0c9b3e4a2d1c0b9a87').expect(404);
      await lire('/api/v1/medias/xyz').expect(404);
    });
  });
});
