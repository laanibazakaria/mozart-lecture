import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreerClesJwt1798041660000 implements MigrationInterface {
  name = 'CreerClesJwt1798041660000';

  async up(base: QueryRunner): Promise<void> {
    await base.query(`
      CREATE TABLE cles_jwt (
        kid uuid NOT NULL,
        cle_privee text NOT NULL,
        cle_publique jsonb NOT NULL,
        cree_le timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT pk_cles_jwt PRIMARY KEY (kid)
      )
    `);
  }

  async down(base: QueryRunner): Promise<void> {
    await base.query('DROP TABLE cles_jwt');
  }
}
