import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreerUtilisateurs1798041600000 implements MigrationInterface {
  name = 'CreerUtilisateurs1798041600000';

  async up(base: QueryRunner): Promise<void> {
    await base.query(`
      CREATE TABLE utilisateurs (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        email text NOT NULL,
        nom text NOT NULL,
        role text NOT NULL,
        empreinte_mot_de_passe text NOT NULL,
        cree_le timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT pk_utilisateurs PRIMARY KEY (id),
        CONSTRAINT uq_utilisateurs_email UNIQUE (email),
        CONSTRAINT ck_utilisateurs_email CHECK (email = lower(email)),
        CONSTRAINT ck_utilisateurs_role CHECK (role IN ('etudiant', 'enseignant'))
      )
    `);
  }

  async down(base: QueryRunner): Promise<void> {
    await base.query('DROP TABLE utilisateurs');
  }
}
