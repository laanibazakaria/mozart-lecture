import { defineConfig } from 'vitest/config';

// Tests contre le vrai MongoDB (docker compose up -d), lancés par npm run test:integration.
// MONGO_URL vient de l'environnement ; les collections d'essai sont supprimées à la fin.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.integration-spec.ts'],
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
