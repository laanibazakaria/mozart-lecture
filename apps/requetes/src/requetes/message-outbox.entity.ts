import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

/**
 * Un message à publier sur Kafka, écrit dans la même transaction que sa demande. Le relais
 * le publie, puis remplit publie_le. Le schéma vient des migrations.
 */
@Entity('outbox')
// Les messages en attente, dans l'ordre : ce que lit le relais.
@Index('ix_outbox_en_attente', { synchronize: false })
export class MessageOutbox {
  /** Identifiant du message, repris dans son enveloppe. */
  @PrimaryColumn('uuid', { primaryKeyConstraintName: 'pk_outbox' })
  id: string;

  /** Ordre d'écriture : deux messages d'une même transaction ont la même date. */
  @Column({
    type: 'bigint',
    generated: 'identity',
    generatedIdentity: 'ALWAYS',
    insert: false,
    update: false,
  })
  position: string;

  @Column('text')
  topic: string;

  /** Clé Kafka : le requeteId. */
  @Column('text')
  cle: string;

  /** L'enveloppe JSON du contrat. */
  @Column('jsonb')
  valeur: object;

  @Column('text', { name: 'x_request_id' })
  xRequestId: string;

  @Column('timestamptz', { name: 'cree_le', default: () => 'now()' })
  creeLe: Date;

  @Column('timestamptz', { name: 'publie_le', nullable: true })
  publieLe: Date | null;
}
