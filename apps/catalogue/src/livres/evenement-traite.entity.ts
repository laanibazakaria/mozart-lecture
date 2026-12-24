import { Column, Entity, PrimaryColumn } from 'typeorm';

/**
 * Événement déjà appliqué à un livre : reçu de nouveau, même après un autre, il est ignoré.
 * Le schéma vient des migrations ; la ligne disparaît avec son livre.
 */
@Entity('evenements_traites')
export class EvenementTraite {
  /** Identifiant du message, dans l'enveloppe. */
  @PrimaryColumn('uuid', { primaryKeyConstraintName: 'pk_evenements_traites' })
  id: string;

  @Column('uuid', { name: 'livre_id' })
  livreId: string;

  @Column('timestamptz', { name: 'traite_le', default: () => 'now()' })
  traiteLe: Date;
}
