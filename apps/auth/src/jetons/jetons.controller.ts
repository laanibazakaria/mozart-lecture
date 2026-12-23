import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import type { JWK } from 'jose';
import { Probleme } from '../commun/probleme.js';
import type { Session } from '../contrats/session.js';
import { UtilisateursService } from '../utilisateurs/utilisateurs.service.js';
import { ClesService } from './cles.service.js';
import { ConnexionDto } from './connexion.dto.js';
import { JetonsService } from './jetons.service.js';

@Controller()
export class JetonsController {
  constructor(
    private readonly utilisateurs: UtilisateursService,
    private readonly jetons: JetonsService,
    private readonly cles: ClesService,
  ) {}

  @Post('api/v1/auth/connexion')
  @HttpCode(200)
  async connecter(@Body() corps: ConnexionDto): Promise<Session> {
    const utilisateur = await this.utilisateurs.authentifier(
      corps.email,
      corps.motDePasse,
    );
    // Une seule réponse, que l'adresse soit inconnue ou le mot de passe faux.
    if (!utilisateur) {
      throw new Probleme(401, 'Adresse ou mot de passe incorrect.');
    }
    return this.jetons.ouvrirSession(utilisateur);
  }

  /** Route interne : la passerelle la lit pour vérifier les jetons, sans l'exposer. */
  @Get('.well-known/jwks.json')
  jwks(): Promise<{ keys: JWK[] }> {
    return this.cles.jwks();
  }
}
