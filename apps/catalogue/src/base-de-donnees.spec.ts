import { readdirSync } from 'node:fs';
import { getMetadataArgsStorage } from 'typeorm';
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

  it('déclare chaque fichier de migration, dans l’ordre de sa date', () => {
    const dates = readdirSync(`${import.meta.dirname}/migrations`)
      .map((fichier) => fichier.split('-', 1)[0])
      .toSorted();
    expect(options.migrations.map((m) => m.name.slice(-13))).toEqual(dates);
    expect(options.migrations.map((m) => new m().name)).toEqual(
      options.migrations.map((m) => m.name),
    );
  });

  it('exclut la colonne interne des lectures ordinaires', () => {
    const exclues = getMetadataArgsStorage()
      .columns.filter((c) => c.options.select === false)
      .map((c) => c.propertyName);
    expect(exclues).toEqual(['dernierEvenementId']);
  });
});
