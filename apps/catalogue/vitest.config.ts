import { defineConfig } from 'vitest/config';

// Un seul lancement pour les tests unitaires (src) et ceux de bout en bout (test).
// Aucun n'a besoin de Docker : la base y est remplacée par un double.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['src/**/*.spec.ts', 'test/**/*.e2e-spec.ts'],
  },
});
