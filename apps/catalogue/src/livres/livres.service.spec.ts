import { readFileSync } from 'node:fs';
import { DataSource, UpdateQueryBuilder } from 'typeorm';
import { optionsBase } from '../base-de-donnees.js';
import { CriteresLivresDto } from './criteres-livres.dto.js';
import { Livre } from './livre.entity.js';
import { LivresService, requeteListe } from './livres.service.js';

describe('requête de la liste', () => {
  // Jamais connectée : elle sert seulement à écrire le SQL.
  const base = new DataSource(
    optionsBase({
      PGHOST: 'localhost',
      PGPORT: 1,
      PGDATABASE: 'essai',
      PGUSER: 'essai',
      PGPASSWORD: 'essai',
    }),
  );

  beforeAll(async () => {
    await (
      base as unknown as { buildMetadatas(): Promise<void> }
    ).buildMetadatas();
  });

  const ecrire = (criteres: Partial<CriteresLivresDto> = {}) => {
    const [sql, valeurs] = requeteListe(
      base.getRepository(Livre),
      Object.assign(new CriteresLivresDto(), criteres),
    ).getQueryAndParameters();
    return { sql: sql.replaceAll('"livre".', '').replaceAll('"', ''), valeurs };
  };

  it('ne lit que les livres disponibles, triés par titre puis par id', () => {
    const { sql, valeurs } = ecrire();
    expect(sql).toMatch(
      /WHERE statut = 'disponible' ORDER BY titre ASC, id ASC LIMIT 20 OFFSET 0$/,
    );
    expect(valeurs).toEqual([]);
  });

  it('calcule la page', () => {
    expect(ecrire({ page: 3, taille: 7 }).sql).toMatch(/LIMIT 7 OFFSET 14$/);
  });

  it('cherche avec l’expression exacte de l’index', () => {
    const migration = readFileSync(
      `${import.meta.dirname}/../migrations/1798110000000-creer-livres.ts`,
      'utf8',
    );
    const expression = /USING gin \((.+) gin_trgm_ops\)/.exec(migration)?.[1];
    expect(expression).toBeDefined();
    expect(ecrire({ q: 'hugo' }).sql).toContain(`${expression} LIKE lower(`);
  });

  it('passe les valeurs en paramètres, et retire leur sens à %, _ et \\', () => {
    const { sql, valeurs } = ecrire({ q: `50%_\\'`, langue: 'fr' });
    expect(valeurs).toEqual(['fr', `%50\\%\\_\\\\'%`]);
    expect(sql).toContain('langue = $1');
    expect(sql).not.toContain('50');
  });

  it('ne lit pas dernier_evenement_id', () => {
    expect(ecrire().sql).not.toContain('evenement');
  });

  it('compare et applique un événement dans un seul UPDATE', async () => {
    let ecrit: [string, unknown[]] | undefined;
    const executer = vi
      .spyOn(UpdateQueryBuilder.prototype, 'execute')
      .mockImplementation(async function (this: UpdateQueryBuilder<Livre>) {
        ecrit = this.getQueryAndParameters() as [string, unknown[]];
        return { raw: [], affected: 1, generatedMaps: [] };
      });
    const issue = await new LivresService(
      base.getRepository(Livre),
    ).appliquerImport({ id: 'e', livreId: 'l', nbChapitres: 3, nbMots: 5210 });
    executer.mockRestore();
    expect(issue).toBe('applique');
    expect(ecrit?.[0]).toMatch(/"maj_le" = greatest\(now\(\), "maj_le" \+/);
    expect(ecrit?.[0]).toMatch(/"dernier_evenement_id" IS DISTINCT FROM \$\d$/);
    expect(ecrit?.[1]).toEqual(
      expect.arrayContaining([3, 5210, 'disponible', 'e', 'l']),
    );
  });
});
