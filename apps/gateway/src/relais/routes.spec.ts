import { readFileSync } from 'node:fs';
import { ROUTES, trouverRoute } from './routes.js';

describe('table des routes', () => {
  it('est celle de docs/contrats/api.md : méthode, chemin, service et accès', () => {
    const contrat = readFileSync(
      `${import.meta.dirname}/../../../../docs/contrats/api.md`,
      'utf8',
    );
    const lignes = contrat.matchAll(
      /^\| (GET|POST|PUT|PATCH|DELETE) (\/api\/\S+) \| (\w+) \| (public|connecté|enseignant) \|/gm,
    );
    const attendues = Array.from(
      lignes,
      ([, methode, chemin, service, acces]) => ({
        methode,
        chemin,
        service,
        acces: acces === 'public' ? 'public' : 'connecte',
      }),
    );
    expect(attendues).toHaveLength(14);
    expect(ROUTES).toEqual(attendues);
  });

  it('distingue les méthodes d’un même chemin', () => {
    expect(trouverRoute('GET', '/api/v1/livres')?.acces).toBe('public');
    expect(trouverRoute('POST', '/api/v1/livres')?.acces).toBe('connecte');
    for (const methode of ['HEAD', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']) {
      expect(trouverRoute(methode, '/api/v1/livres')).toBeUndefined();
    }
  });
});
