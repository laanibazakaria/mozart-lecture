import { connect, createServer, type AddressInfo } from 'node:net';
import { messageDe } from './message-erreur.js';

describe('messageDe', () => {
  it('cite les deux adresses de localhost quand rien n’y répond', async () => {
    // Un port libre, sûrement fermé : celui d'un serveur que l'on vient d'arrêter.
    const serveur = createServer();
    await new Promise<void>((suite) => {
      serveur.listen(0, suite);
    });
    const { port } = serveur.address() as AddressInfo;
    await new Promise((suite) => {
      serveur.close(suite);
    });
    const erreur = await new Promise<Error>((suite) => {
      connect({
        port,
        host: 'localhost',
        autoSelectFamily: true,
        // Ne dépend pas de la façon dont la machine connaît « localhost ».
        lookup: (_nom, _options, rappel) => {
          rappel(null, [
            { address: '::1', family: 6 },
            { address: '127.0.0.1', family: 4 },
          ]);
        },
      }).once('error', suite);
    });
    expect(erreur.message).toBe('');
    expect(messageDe(erreur)).toContain(`127.0.0.1:${port}`);
    expect(messageDe(erreur)).toContain(`::1:${port}`);
  });

  it.each<[unknown, string]>([
    [new Error('panne'), 'panne'],
    [new AggregateError([new Error('a')], 'message propre'), 'message propre'],
    [new AggregateError([new Error('a'), new Error('a')]), 'a'],
    [new AggregateError([]), 'cause inconnue'],
    [new Error(''), 'cause inconnue'],
    [new TypeError('fetch failed', { cause: new Error('refus') }), 'refus'],
    [new TypeError('fetch failed'), 'fetch failed'],
    ['texte', 'cause inconnue'],
    [undefined, 'cause inconnue'],
  ])('n’est jamais vide (%#)', (erreur, attendu) => {
    expect(messageDe(erreur)).toBe(attendu);
  });
});
