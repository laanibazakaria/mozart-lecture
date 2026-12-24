import { readdirSync } from 'node:fs';
import { Logger } from '@nestjs/common';
import { getMetadataArgsStorage, type QueryRunner } from 'typeorm';
import { optionsBase } from './base-de-donnees.js';
import { ClientBorne } from './commun/client-borne.js';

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

  it('borne la connexion et chaque requête, sous le délai du consommateur', () => {
    expect(options.connectTimeoutMS).toBe(3000);
    expect(options.extra).toEqual({
      statement_timeout: 4000,
      query_timeout: 4500,
      Client: ClientBorne,
    });
  });

  it('survit à la perte d’une connexion inactive', () => {
    const avertir = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});
    options.poolErrorHandler(new Error('panne'));
    expect(avertir).toHaveBeenCalledWith('Connexion perdue : panne');
    avertir.mockRestore();
  });

  it('crée le tri français, l’index et toutes les contraintes des entités', async () => {
    const instructions: string[] = [];
    const base = {
      query: async (sql: string) => {
        instructions.push(sql.replace(/\s+/g, ' '));
      },
    } as unknown as QueryRunner;
    for (const Migration of options.migrations) await new Migration().up(base);
    const schema = instructions.join('\n');

    expect(schema).toContain('titre text COLLATE "fr-x-icu" NOT NULL');
    expect(schema).toContain('auteur text COLLATE "fr-x-icu" NOT NULL');
    expect(schema).toContain('CREATE INDEX ix_livres_recherche');
    const { checks } = getMetadataArgsStorage();
    expect(checks).toHaveLength(8);
    for (const { name, expression } of checks) {
      expect(schema).toContain(`CONSTRAINT ${name} CHECK (${expression})`);
    }
    // La clé unique qui fait reconnaître un événement déjà traité.
    expect(schema).toContain(
      'CONSTRAINT pk_evenements_traites PRIMARY KEY (id)',
    );
  });
});
