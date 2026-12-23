import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SignJWT } from 'jose';
import type { Configuration } from '../config.js';
import type { Session } from '../contrats/session.js';
import type { UtilisateurPublic } from '../contrats/utilisateur.js';
import { ALGORITHME, ClesService } from './cles.service.js';

@Injectable()
export class JetonsService {
  constructor(
    private readonly cles: ClesService,
    private readonly config: ConfigService<Configuration, true>,
  ) {}

  /** Ouvre une session : un JWT signé, aux revendications fixées par le contrat. */
  async ouvrirSession(utilisateur: UtilisateurPublic): Promise<Session> {
    const { kid, privee } = this.cles.cleDeSignature();
    const expireDans = this.config.get('JWT_DUREE_S', { infer: true });
    const maintenant = Math.floor(Date.now() / 1000);

    const jeton = await new SignJWT({
      role: utilisateur.role,
      nom: utilisateur.nom,
    })
      .setProtectedHeader({ alg: ALGORITHME, typ: 'JWT', kid })
      .setIssuer(this.config.get('JWT_EMETTEUR', { infer: true }))
      .setAudience(this.config.get('JWT_AUDIENCE', { infer: true }))
      .setSubject(utilisateur.id)
      .setIssuedAt(maintenant)
      .setExpirationTime(maintenant + expireDans)
      .sign(privee);

    return { jeton, expireDans, utilisateur };
  }
}
