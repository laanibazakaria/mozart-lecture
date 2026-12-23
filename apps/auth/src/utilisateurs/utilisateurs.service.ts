import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { argon2id, hash } from 'argon2';
import { QueryFailedError, type Repository } from 'typeorm';
import { Probleme } from '../commun/probleme.js';
import type { Role, UtilisateurPublic } from '../contrats/utilisateur.js';
import { Utilisateur } from './utilisateur.entity.js';

export interface NouveauCompte {
  email: string;
  motDePasse: string;
  nom: string;
  role: Role;
}

@Injectable()
export class UtilisateursService {
  constructor(
    @InjectRepository(Utilisateur)
    private readonly comptes: Repository<Utilisateur>,
  ) {}

  /**
   * Crée un compte ; 409 si l'adresse est prise. La contrainte d'unicité de la base tranche,
   * sans lecture préalable : deux inscriptions simultanées ne créent qu'un compte.
   */
  async creer(compte: NouveauCompte): Promise<UtilisateurPublic> {
    const { email, motDePasse, nom, role } = compte;
    const nouveau = this.comptes.create({
      email: email.toLowerCase(),
      nom,
      role,
      empreinteMotDePasse: await hash(motDePasse, { type: argon2id }),
    });
    try {
      return versPublic(await this.comptes.save(nouveau));
    } catch (erreur) {
      if (estAdressePrise(erreur)) {
        throw new Probleme(409, 'Un compte existe déjà avec cette adresse.');
      }
      throw erreur;
    }
  }

  async trouverParId(id: string): Promise<UtilisateurPublic | null> {
    const compte = await this.comptes.findOneBy({ id });
    return compte && versPublic(compte);
  }

  async trouverParEmail(email: string): Promise<UtilisateurPublic | null> {
    const compte = await this.comptes.findOneBy({ email: email.toLowerCase() });
    return compte && versPublic(compte);
  }
}

/** Ne garde que les champs du contrat : l'empreinte ne sort jamais du service. */
function versPublic({ id, email, nom, role }: Utilisateur): UtilisateurPublic {
  return { id, email, nom, role };
}

function estAdressePrise(erreur: unknown): boolean {
  if (!(erreur instanceof QueryFailedError)) return false;
  const { code, constraint } = erreur.driverError as {
    code?: string;
    constraint?: string;
  };
  return code === '23505' && constraint === 'uq_utilisateurs_email';
}
