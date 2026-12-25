import { defineConfig } from 'vitest/config';

// Un seul lancement pour les tests unitaires (src) et ceux de bout en bout (test).
// Aucun n'a besoin de Docker, d'espeak-ng ni d'un autre service : contenu y est remplacé
// par un faux serveur HTTP.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['src/**/*.spec.ts', 'test/**/*.e2e-spec.ts'],
  },
});
