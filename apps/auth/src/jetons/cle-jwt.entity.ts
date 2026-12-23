import type { JWK } from 'jose';
import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

/** Paire de clés RS256 qui signe les jetons. Le schéma vient des migrations. */
@Entity('cles_jwt')
export class CleJwt {
  /** Identifiant de la clé : l'en-tête « kid » des jetons. */
  @PrimaryColumn('uuid', { primaryKeyConstraintName: 'pk_cles_jwt' })
  kid: string;

  /**
   * Clé privée PKCS #8 (PEM), non chiffrée : limite connue du projet. Exclue des lectures
   * ordinaires : seule la signature la demande.
   */
  @Column('text', { name: 'cle_privee', select: false })
  clePrivee: string;

  /** Clé publique (JWK), la seule partie publiée dans le JWKS. */
  @Column('jsonb', { name: 'cle_publique' })
  clePublique: JWK;

  @CreateDateColumn({ name: 'cree_le', type: 'timestamptz' })
  creeLe: Date;
}
