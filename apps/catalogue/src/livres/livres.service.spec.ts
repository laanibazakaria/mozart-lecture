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

  it('compare les deux côtés de la recherche avec les mêmes règles de casse', () => {
    expect(ecrire({ q: 'hugo' }).sql).toContain(
      'LIKE lower(CAST($1 AS text) COLLATE fr-x-icu)',
    );
  });

  describe('appliquerImport', () => {
    const EVENEMENT = { id: 'e', livreId: 'l', nbChapitres: 3, nbMots: 5210 };

    /** Joue l'import dans une fausse transaction, et note chaque écriture. */
    const appliquer = async (notes: unknown[], existe: boolean) => {
      const ecrits: [string, unknown[]][] = [];
      const depot = base.getRepository(Livre);
      const transaction = vi
        .spyOn(depot.manager, 'transaction')
        .mockImplementation(((action: (m: unknown) => Promise<unknown>) =>
          action({
            query: async (sql: string, valeurs: unknown[]) => {
              ecrits.push([sql, valeurs]);
              return notes;
            },
            existsBy: async () => existe,
            createQueryBuilder: () => base.createQueryBuilder(),
          })) as typeof depot.manager.transaction);
      const executer = vi
        .spyOn(UpdateQueryBuilder.prototype, 'execute')
        .mockImplementation(async function (this: UpdateQueryBuilder<Livre>) {
          ecrits.push(this.getQueryAndParameters() as [string, unknown[]]);
          return { raw: [], affected: 1, generatedMaps: [] };
        });
      const issue = await new LivresService(depot).appliquerImport(EVENEMENT);
      expect(transaction).toHaveBeenCalledOnce();
      transaction.mockRestore();
      executer.mockRestore();
      return { issue, ecrits };
    };

    it('note l’événement, puis met le livre à jour, dans une transaction', async () => {
      const { issue, ecrits } = await appliquer([{ id: 'e' }], true);
      expect(issue).toBe('applique');
      expect(ecrits).toHaveLength(2);
      const [[noter, cles], [modifier, valeurs]] = ecrits;
      expect(noter).toMatch(
        /INSERT INTO evenements_traites[^]+ON CONFLICT \(id\) DO NOTHING/,
      );
      expect(cles).toEqual(['e', 'l']);
      expect(modifier).toMatch(/"maj_le" = greatest\(now\(\), "?maj_le"? \+/);
      expect(valeurs).toEqual([3, 5210, 'disponible', 'l']);
    });

    it.each([
      ['deja-traite', true],
      ['inconnu', false],
    ] as const)('ne change rien : %s', async (attendu, existe) => {
      const { issue, ecrits } = await appliquer([], existe);
      expect(issue).toBe(attendu);
      expect(ecrits).toHaveLength(1);
    });
  });
});
