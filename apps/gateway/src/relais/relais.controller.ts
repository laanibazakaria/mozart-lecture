import { All, Controller, Req, Res, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { cheminDe } from '../commun/contexte-requete.js';
import { Probleme } from '../commun/probleme.js';
import { IdentiteService } from '../identite/identite.service.js';
import { RelaisService } from './relais.service.js';
import { trouverRoute } from './routes.js';

/**
 * Toute adresse hors de /sante arrive ici ; seules les routes du contrat sont relayées.
 * La limite de débit passe la première : une adresse inconnue ou un mauvais jeton compte.
 */
@UseGuards(ThrottlerGuard)
@Controller()
export class RelaisController {
  constructor(
    private readonly identites: IdentiteService,
    private readonly relais: RelaisService,
  ) {}

  @All('{*chemin}')
  async relayer(
    @Req() requete: Request,
    @Res() reponse: Response,
  ): Promise<void> {
    supprimerIdentiteDuClient(requete);

    const route = trouverRoute(requete.method, cheminDe(requete));
    if (!route) throw new Probleme(404, 'Aucune ressource à cette adresse.');

    // Une route publique ne regarde pas le jeton : bon ou mauvais, il ne change rien.
    if (route.acces === 'connecte') {
      const identite = await this.identites.identifier(requete);
      if (!identite) {
        throw new Probleme(401, 'Jeton absent, invalide ou expiré.');
      }
      requete.headers['x-utilisateur-id'] = identite.id;
      requete.headers['x-utilisateur-role'] = identite.role;
      // Le client a pu partir pendant la lecture des clés : plus rien à relayer.
      if (reponse.destroyed) return;
    }
    await this.relais.relayer(route.service, requete, reponse);
  }
}

/** Seule la passerelle dit qui est l'utilisateur : ces en-têtes ne viennent jamais du client. */
function supprimerIdentiteDuClient({ headers }: Request): void {
  for (const nom of Object.keys(headers)) {
    if (nom.startsWith('x-utilisateur-')) delete headers[nom];
  }
}
