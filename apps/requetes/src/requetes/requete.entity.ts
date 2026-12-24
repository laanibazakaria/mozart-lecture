import { Check, Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import type { StatutRequete, TypeRequete } from '../contrats/requete.js';

/** Une demande de résumé ou d'audio. Le schéma vient des migrations ; l'entité le décrit. */
@Entity('requetes')
@Check('ck_requetes_chapitre', 'chapitre >= 1')
@Check('ck_requetes_type', "type IN ('RESUME', 'AUDIO')")
@Check(
  'ck_requetes_statut',
  "statut IN ('en_attente', 'en_cours', 'termine', 'echec')",
)
@Check('ck_requetes_resultat', "resultat_id ~ '^[0-9a-f]{24}$'")
@Check('ck_requetes_erreur', 'char_length(erreur) <= 500')
@Check('ck_requetes_cle', 'char_length(cle_idempotence) BETWEEN 1 AND 200')
// Même clé, même utilisateur : une seule demande (docs/contrats/api.md).
@Index('ux_requetes_cle', ['utilisateurId', 'cleIdempotence'], {
  unique: true,
})
// Mes demandes : les 50 plus récentes d'un utilisateur.
@Index('ix_requetes_utilisateur', { synchronize: false })
export class Requete {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'pk_requetes' })
  id: string;

  @Column('uuid', { name: 'utilisateur_id' })
  utilisateurId: string;

  /** Le livre n'est pas vérifié : un chapitre inexistant fera échouer la demande. */
  @Column('uuid', { name: 'livre_id' })
  livreId: string;

  @Column('integer')
  chapitre: number;

  @Column('text')
  type: TypeRequete;

  @Column('text', { default: 'en_attente' })
  statut: StatutRequete;

  /** Identifiant MongoDB du résultat, une fois la demande « termine ». */
  @Column('text', { name: 'resultat_id', nullable: true })
  resultatId: string | null;

  @Column('text', { nullable: true })
  erreur: string | null;

  @Column('text', { name: 'cle_idempotence', nullable: true })
  cleIdempotence: string | null;

  @Column('timestamptz', { name: 'cree_le', default: () => 'now()' })
  creeLe: Date;

  @Column('timestamptz', { name: 'maj_le', default: () => 'now()' })
  majLe: Date;
}
