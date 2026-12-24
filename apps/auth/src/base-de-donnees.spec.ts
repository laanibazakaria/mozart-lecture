import { readdirSync } from 'node:fs';
import { Logger } from '@nestjs/common';
import { getMetadataArgsStorage } from 'typeorm';
import { optionsBase } from './base-de-donnees.js';
import { ClientBorne } from './commun/client-borne.js';

const options = optionsBase({
  PGHOST: 'localhost',
  PGPORT: 5432,
  PGDATABASE: 'auth',
  PGUSER: 'auth',
  PGPASSWORD: 'essai',
});

describe('optionsBase', () => {
  it('confie le schéma aux seules migrations', () => {
    expect(options.synchronize).toBe(false);
    expect(options.migrationsRun).toBe(true);
    expect(options.installExtensions).toBe(false);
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

  it('borne la connexion et chaque requête', () => {
    expect(options.connectTimeoutMS).toBe(3000);
    expect(options.extra).toEqual({
      statement_timeout: 4000,
      query_timeout: 4500,
      Client: ClientBorne,
    });
  });

  it('survit à la perte d’une connexion inactive, et en cite la cause', () => {
    const avertir = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});
    options.poolErrorHandler(new AggregateError([new Error('panne')]));
    expect(avertir).toHaveBeenCalledWith('Connexion perdue : panne');
    avertir.mockRestore();
  });

  it('exclut les secrets des lectures ordinaires', () => {
    const exclues = getMetadataArgsStorage()
      .columns.filter((c) => c.options.select === false)
      .map((c) => c.propertyName);
    expect(exclues.toSorted()).toEqual(['clePrivee', 'empreinteMotDePasse']);
  });
});
