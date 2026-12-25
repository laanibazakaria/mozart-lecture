import mongoose, { mongo, MongooseError } from 'mongoose';
import { estPanneBase } from './panne-base.js';

describe('estPanneBase', () => {
  it.each([
    ['réseau', new mongo.MongoNetworkError('connection closed')],
    ['délai réseau', new mongo.MongoNetworkTimeoutError('timed out')],
    ['pas connecté', new mongo.MongoNotConnectedError('not connected')],
    ['topologie fermée', new mongo.MongoTopologyClosedError()],
    [
      'arrêt du serveur',
      new mongo.MongoServerError({ message: 'shutdown', code: 91 }),
    ],
    [
      'plus de primaire',
      new mongo.MongoServerError({ message: 'not primary', code: 10107 }),
    ],
    [
      'attente de connexion',
      new MongooseError(
        'Operation `chapitres.find()` buffering timed out after 10000ms',
      ),
    ],
  ])('reconnaît une panne : %s', (_nom, erreur) => {
    expect(estPanneBase(erreur)).toBe(true);
  });

  it('reconnaît le choix de serveur impossible, tel que Mongoose le renvoie', () => {
    const erreur = new mongoose.Error.MongooseServerSelectionError(
      'connect ECONNREFUSED 127.0.0.1:27017',
    );
    expect(estPanneBase(erreur)).toBe(true);
  });

  it.each([
    ['doublon', new mongo.MongoServerError({ message: 'E11000', code: 11000 })],
    ['autre erreur Mongoose', new MongooseError('Cast to ObjectId failed')],
    ['erreur ordinaire', new Error('connection closed')],
    ['valeur quelconque', 'ECONNREFUSED'],
  ])('ne prend pas pour une panne : %s', (_nom, erreur) => {
    expect(estPanneBase(erreur)).toBe(false);
  });
});
