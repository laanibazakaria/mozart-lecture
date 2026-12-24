import { Body, Controller, Get, Param, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { Probleme } from '../commun/probleme.js';
import { UtilisateurId } from '../commun/utilisateur.decorator.js';
import type { RequetePublique } from '../contrats/requete.js';
import { CreationRequeteDto } from './creation-requete.dto.js';
import { versPublique } from './enveloppe.js';
import { RequetesService } from './requetes.service.js';

const CHEMIN = '/api/v1/requetes';
/** De 1 à 200 caractères visibles ou espaces : la clé est enregistrée telle quelle. */
const CLE = /^[\x20-\x7e]{1,200}$/;

@Controller('api/v1/requetes')
export class RequetesController {
  constructor(private readonly requetes: RequetesService) {}

  /** 202 et Location pour une nouvelle demande ; 200 et la même demande pour la même clé. */
  @Post()
  async creer(
    @UtilisateurId() utilisateurId: string,
    @Body() corps: CreationRequeteDto,
    @Req() requete: Request,
    @Res({ passthrough: true }) reponse: Response,
  ): Promise<RequetePublique> {
    const { requete: demande, creee } = await this.requetes.creer(
      utilisateurId,
      corps,
      lireCle(requete),
    );
    reponse.status(creee ? 202 : 200);
    reponse.setHeader('location', `${CHEMIN}/${demande.id}`);
    return versPublique(demande);
  }

  /** Les 50 demandes les plus récentes de l'utilisateur. */
  @Get()
  async lister(
    @UtilisateurId() utilisateurId: string,
  ): Promise<RequetePublique[]> {
    return (await this.requetes.lister(utilisateurId)).map(versPublique);
  }

  @Get(':id')
  async trouver(
    @UtilisateurId() utilisateurId: string,
    @Param('id') id: string,
  ): Promise<RequetePublique> {
    return versPublique(await this.requetes.trouver(id, utilisateurId));
  }
}

/** En-tête Idempotency-Key, facultatif. Présent mais invalide : 400. */
function lireCle(requete: Request): string | null {
  const cle = requete.get('idempotency-key');
  if (cle === undefined) return null;
  if (!CLE.test(cle)) {
    throw new Probleme(
      400,
      '« Idempotency-Key » : de 1 à 200 caractères ASCII visibles attendus.',
    );
  }
  return cle;
}
