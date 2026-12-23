import { Body, Controller, Get, Post } from '@nestjs/common';
import { Probleme } from '../commun/probleme.js';
import { Utilisateur } from '../commun/utilisateur.decorator.js';
import type { UtilisateurPublic } from '../contrats/utilisateur.js';
import { InscriptionDto } from './inscription.dto.js';
import { UtilisateursService } from './utilisateurs.service.js';

@Controller('api/v1/auth')
export class UtilisateursController {
  constructor(private readonly utilisateurs: UtilisateursService) {}

  /** Crée toujours un compte étudiant. */
  @Post('inscription')
  inscrire(@Body() corps: InscriptionDto): Promise<UtilisateurPublic> {
    const { email, motDePasse, nom } = corps;
    return this.utilisateurs.creer({
      email,
      motDePasse,
      nom,
      role: 'etudiant',
    });
  }

  @Get('moi')
  async moi(@Utilisateur() id: string): Promise<UtilisateurPublic> {
    const utilisateur = await this.utilisateurs.trouverParId(id);
    if (!utilisateur) throw new Probleme(401, "Ce compte n'existe plus.");
    return utilisateur;
  }
}
