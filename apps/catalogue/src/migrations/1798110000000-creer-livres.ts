import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreerLivres1798110000000 implements MigrationInterface {
  name = 'CreerLivres1798110000000';

  async up(base: QueryRunner): Promise<void> {
    // Découpe les textes en groupes de trois lettres, pour chercher au milieu d'un titre.
    await base.query('CREATE EXTENSION IF NOT EXISTS pg_trgm');

    // « fr-x-icu » : ordre alphabétique français, où « École » précède « Zadig ».
    await base.query(`
      CREATE TABLE livres (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        titre text COLLATE "fr-x-icu" NOT NULL,
        auteur text COLLATE "fr-x-icu" NOT NULL,
        annee integer,
        langue text NOT NULL,
        resume text,
        statut text NOT NULL DEFAULT 'brouillon',
        nb_chapitres integer NOT NULL DEFAULT 0,
        nb_mots integer NOT NULL DEFAULT 0,
        dernier_evenement_id uuid,
        cree_le timestamptz NOT NULL DEFAULT now(),
        maj_le timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT pk_livres PRIMARY KEY (id),
        CONSTRAINT ck_livres_titre
          CHECK (char_length(titre) <= 200 AND titre ~ '\\S'),
        CONSTRAINT ck_livres_auteur
          CHECK (char_length(auteur) <= 200 AND auteur ~ '\\S'),
        CONSTRAINT ck_livres_annee CHECK (annee BETWEEN -3000 AND 2100),
        CONSTRAINT ck_livres_langue CHECK (langue ~ '^[a-z]{2}$'),
        CONSTRAINT ck_livres_resume
          CHECK (char_length(resume) <= 2000 AND resume ~ '\\S'),
        CONSTRAINT ck_livres_statut CHECK (statut IN ('brouillon', 'disponible')),
        CONSTRAINT ck_livres_nb_chapitres CHECK (nb_chapitres >= 0),
        CONSTRAINT ck_livres_nb_mots CHECK (nb_mots >= 0)
      )
    `);

    // fastupdate = off : sinon les ajouts récents attendent dans une liste à part, et
    // PostgreSQL préfère alors lire toute la table.
    await base.query(`
      CREATE INDEX ix_livres_recherche ON livres
        USING gin (lower(titre || ' ' || auteur) gin_trgm_ops)
        WITH (fastupdate = off)
    `);
  }

  async down(base: QueryRunner): Promise<void> {
    await base.query('DROP TABLE livres');
    await base.query('DROP EXTENSION pg_trgm');
  }
}
