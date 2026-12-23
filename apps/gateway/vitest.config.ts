import { defineConfig } from 'vitest/config';

// Un seul lancement pour les tests unitaires (src) et ceux de bout en bout (test).
// Aucun n'a besoin de Docker ni d'un service lancé : de faux services les remplacent.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['src/**/*.spec.ts', 'test/**/*.e2e-spec.ts'],
  },
});
