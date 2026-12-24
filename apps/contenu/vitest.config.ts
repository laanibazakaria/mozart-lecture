import { defineConfig } from 'vitest/config';

// Un seul lancement pour les tests unitaires (src) et ceux de bout en bout (test).
// Aucun n'a besoin de Docker : MongoDB et Kafka y sont remplacés par des doubles.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['src/**/*.spec.ts', 'test/**/*.e2e-spec.ts'],
    // Le premier test de chaque fichier démarre NestJS : lent sur un poste chargé.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
