import { Check, Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import type { StatutLivre } from '../contrats/livre.js';

/** Fiche d'un livre. Le schéma vient des migrations ; l'entité le décrit. */
@Entity('livres')
@Check('ck_livres_titre', "char_length(titre) <= 200 AND titre ~ '\\S'")
@Check('ck_livres_auteur', "char_length(auteur) <= 200 AND auteur ~ '\\S'")
@Check('ck_livres_annee', 'annee BETWEEN -3000 AND 2100')
@Check('ck_livres_langue', "langue ~ '^[a-z]{2}$'")
@Check('ck_livres_resume', "char_length(resume) <= 2000 AND resume ~ '\\S'")
@Check('ck_livres_statut', "statut IN ('brouillon', 'disponible')")
@Check('ck_livres_nb_chapitres', 'nb_chapitres >= 0')
@Check('ck_livres_nb_mots', 'nb_mots >= 0')
// TypeORM ne sait pas décrire cet index : sa définition est dans la migration.
@Index('ix_livres_recherche', { synchronize: false })
export class Livre {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'pk_livres' })
  id: string;

  @Column({ type: 'text', collation: 'fr-x-icu' })
  titre: string;

  @Column({ type: 'text', collation: 'fr-x-icu' })
  auteur: string;

  /** Négative avant notre ère. */
  @Column('integer', { nullable: true })
  annee: number | null;

  /** Code ISO 639-1 : « fr », « en »... */
  @Column('text')
  langue: string;

  @Column('text', { nullable: true })
  resume: string | null;

  @Column('text', { default: 'brouillon' })
  statut: StatutLivre;

  @Column('integer', { name: 'nb_chapitres', default: 0 })
  nbChapitres: number;

  @Column('integer', { name: 'nb_mots', default: 0 })
  nbMots: number;

  /** Dernier événement appliqué, pour ignorer un message reçu deux fois. Jamais publié. */
  @Column('uuid', {
    name: 'dernier_evenement_id',
    nullable: true,
    select: false,
  })
  dernierEvenementId: string | null;

  @Column('timestamptz', { name: 'cree_le', default: () => 'now()' })
  creeLe: Date;

  /** Égale à creeLe à la création ; ensuite, seul le SQL des mises à jour la change. */
  @Column('timestamptz', { name: 'maj_le', default: () => 'now()' })
  majLe: Date;
}
