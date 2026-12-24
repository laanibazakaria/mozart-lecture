import { optionsBase } from './base-de-donnees.js';

describe('optionsBase', () => {
  const options = optionsBase({
    PGHOST: 'localhost',
    PGPORT: 5432,
    PGDATABASE: 'catalogue',
    PGUSER: 'catalogue',
    PGPASSWORD: 'essai',
  });

  it('confie le schéma aux seules migrations', () => {
    expect(options.synchronize).toBe(false);
    expect(options.migrationsRun).toBe(true);
    expect(options.installExtensions).toBe(false);
  });

  it('n’écrit pas les requêtes SQL au journal', () => {
    expect(options.logging).toBe(false);
  });
});
