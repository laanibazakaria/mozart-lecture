import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Les demandes et leur boîte d'envoi (outbox), dans la base « requetes ». */
export class CreerRequetes1798130000000 implements MigrationInterface {
  name = 'CreerRequetes1798130000000';

  async up(base: QueryRunner): Promise<void> {
    await base.query(`
      CREATE TABLE requetes (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        utilisateur_id uuid NOT NULL,
        livre_id uuid NOT NULL,
        chapitre integer NOT NULL,
        type text NOT NULL,
        statut text NOT NULL DEFAULT 'en_attente',
        resultat_id text,
        erreur text,
        cle_idempotence text,
        cree_le timestamptz NOT NULL DEFAULT now(),
        maj_le timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT pk_requetes PRIMARY KEY (id),
        CONSTRAINT ck_requetes_chapitre CHECK (chapitre >= 1),
        CONSTRAINT ck_requetes_type CHECK (type IN ('RESUME', 'AUDIO')),
        CONSTRAINT ck_requetes_statut
          CHECK (statut IN ('en_attente', 'en_cours', 'termine', 'echec')),
        CONSTRAINT ck_requetes_resultat CHECK (resultat_id ~ '^[0-9a-f]{24}$'),
        CONSTRAINT ck_requetes_erreur CHECK (char_length(erreur) <= 500),
        CONSTRAINT ck_requetes_cle
          CHECK (char_length(cle_idempotence) BETWEEN 1 AND 200)
      )
    `);
    // Une demande sans clé n'entre pas dans l'index : NULL n'est égal à rien.
    await base.query(`
      CREATE UNIQUE INDEX ux_requetes_cle
        ON requetes (utilisateur_id, cle_idempotence)
    `);
    await base.query(`
      CREATE INDEX ix_requetes_utilisateur
        ON requetes (utilisateur_id, cree_le DESC, id DESC)
    `);

    await base.query(`
      CREATE TABLE outbox (
        id uuid NOT NULL,
        position bigint GENERATED ALWAYS AS IDENTITY,
        topic text NOT NULL,
        cle text NOT NULL,
        valeur jsonb NOT NULL,
        x_request_id text NOT NULL,
        cree_le timestamptz NOT NULL DEFAULT now(),
        publie_le timestamptz,
        CONSTRAINT pk_outbox PRIMARY KEY (id)
      )
    `);
    // Partiel : il ne garde que les messages en attente, et reste petit.
    await base.query(`
      CREATE INDEX ix_outbox_en_attente ON outbox (position)
        WHERE publie_le IS NULL
    `);
  }

  async down(base: QueryRunner): Promise<void> {
    await base.query('DROP TABLE outbox');
    await base.query('DROP TABLE requetes');
  }
}
