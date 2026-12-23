import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import type { Role } from '../contrats/utilisateur.js';

/** Compte d'un utilisateur. Le schéma vient des migrations ; l'entité le décrit. */
@Entity('utilisateurs')
@Unique('uq_utilisateurs_email', ['email'])
@Check('ck_utilisateurs_email', 'email = lower(email)')
@Check('ck_utilisateurs_role', "role IN ('etudiant', 'enseignant')")
export class Utilisateur {
  @PrimaryGeneratedColumn('uuid', {
    primaryKeyConstraintName: 'pk_utilisateurs',
  })
  id: string;

  /** Toujours en minuscules. */
  @Column('text')
  email: string;

  @Column('text')
  nom: string;

  @Column('text')
  role: Role;

  /** Empreinte argon2id. Exclue des lectures ordinaires : la connexion la demande. */
  @Column('text', { name: 'empreinte_mot_de_passe', select: false })
  empreinteMotDePasse: string;

  @CreateDateColumn({ name: 'cree_le', type: 'timestamptz' })
  creeLe: Date;
}
