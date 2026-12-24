import { defineConfig } from 'vitest/config';

// Tests d'intégration : contre le vrai PostgreSQL (docker compose up -d), dans un schéma
// temporaire de la base « requetes », créé puis supprimé par le test. npm test ne les lance
// pas : il tourne sans Docker.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.integration-spec.ts'],
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
});
