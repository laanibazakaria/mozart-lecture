import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Retient tous les événements appliqués, et non plus seulement le dernier de chaque livre. */
export class CreerEvenementsTraites1798120000000 implements MigrationInterface {
  name = 'CreerEvenementsTraites1798120000000';

  async up(base: QueryRunner): Promise<void> {
    await base.query(`
      CREATE TABLE evenements_traites (
        id uuid NOT NULL,
        livre_id uuid NOT NULL,
        traite_le timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT pk_evenements_traites PRIMARY KEY (id),
        CONSTRAINT fk_evenements_traites_livre
          FOREIGN KEY (livre_id) REFERENCES livres (id) ON DELETE CASCADE
      )
    `);
    // Sans cet index, supprimer un livre lirait toute la table.
    await base.query(
      'CREATE INDEX ix_evenements_traites_livre ON evenements_traites (livre_id)',
    );
    await base.query(`
      INSERT INTO evenements_traites (id, livre_id, traite_le)
        SELECT dernier_evenement_id, id, maj_le FROM livres
        WHERE dernier_evenement_id IS NOT NULL
        ON CONFLICT DO NOTHING
    `);
    await base.query('ALTER TABLE livres DROP COLUMN dernier_evenement_id');
  }

  async down(base: QueryRunner): Promise<void> {
    await base.query('ALTER TABLE livres ADD COLUMN dernier_evenement_id uuid');
    await base.query(`
      UPDATE livres SET dernier_evenement_id = (
        SELECT e.id FROM evenements_traites e WHERE e.livre_id = livres.id
        ORDER BY e.traite_le DESC LIMIT 1
      )
    `);
    await base.query('DROP TABLE evenements_traites');
  }
}
