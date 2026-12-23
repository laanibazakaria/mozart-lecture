import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import {
  createRemoteJWKSet,
  customFetch,
  errors,
  jwtVerify,
  type JWTPayload,
  type JWTVerifyGetKey,
} from 'jose';
import { idRequeteCourante } from '../commun/contexte-requete.js';
import { Probleme } from '../commun/probleme.js';
import type { Configuration } from '../config.js';

/** Utilisateur connecté, tiré de son jeton vérifié. */
export interface Identite {
  id: string;
  role: 'etudiant' | 'enseignant';
}

const DELAI_JWKS_MS = 3000;
/** Durée de vie des clés en cache ; ensuite, elles sont relues à la demande suivante. */
const CACHE_JWKS_MS = 10 * 60_000;
/** Un « kid » inconnu fait relire les clés, mais pas plus d'une fois dans ce délai. */
const REPOS_JWKS_MS = 30_000;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Vérifie les jetons émis par auth, avec sa clé publique (JWKS) gardée en cache. */
@Injectable()
export class IdentiteService {
  private readonly journal = new Logger(IdentiteService.name);
  private readonly clesAuth: JWTVerifyGetKey;
  private readonly emetteur: string;
  private readonly audience: string;

  constructor(config: ConfigService<Configuration, true>) {
    this.emetteur = config.get('JWT_EMETTEUR', { infer: true });
    this.audience = config.get('JWT_AUDIENCE', { infer: true });
    this.clesAuth = createRemoteJWKSet(
      new URL(config.get('JWKS_URL', { infer: true })),
      {
        timeoutDuration: DELAI_JWKS_MS,
        cacheMaxAge: CACHE_JWKS_MS,
        cooldownDuration: REPOS_JWKS_MS,
        [customFetch]: lireAvecSuivi,
      },
    );
  }

  /**
   * L'utilisateur du jeton « Bearer », ou null si le jeton est absent, invalide ou expiré.
   * Lève un 504 si auth ne donne pas sa clé publique à temps, un 502 si elle est illisible :
   * le jeton n'est alors pas en cause.
   */
  async identifier(requete: Request): Promise<Identite | null> {
    const jeton = /^Bearer +(\S+)$/i.exec(requete.get('authorization') ?? '');
    if (!jeton) return null;
    try {
      const { payload } = await jwtVerify(
        jeton[1],
        (entete, jws) => this.trouverCle(entete, jws),
        {
          // Fixé ici : l'algorithme n'est jamais choisi par le jeton.
          algorithms: ['RS256'],
          issuer: this.emetteur,
          audience: this.audience,
          requiredClaims: ['sub', 'exp'],
        },
      );
      return versIdentite(payload);
    } catch (erreur) {
      if (erreur instanceof errors.JOSEError) return null;
      throw erreur;
    }
  }

  /** Sépare « cette clé n'existe pas », un 401, de « auth ne donne pas ses clés », une panne. */
  private async trouverCle(
    ...[entete, jws]: Parameters<JWTVerifyGetKey>
  ): Promise<Awaited<ReturnType<JWTVerifyGetKey>>> {
    try {
      return await this.clesAuth(entete, jws);
    } catch (erreur) {
      if (
        erreur instanceof errors.JWKSNoMatchingKey ||
        erreur instanceof errors.JWKSMultipleMatchingKeys
      ) {
        throw erreur;
      }
      this.journal.warn(
        `Clé publique d'auth illisible : ${erreur instanceof Error ? erreur.message : 'cause inconnue'}`,
      );
      throw new Probleme(
        erreur instanceof errors.JWKSTimeout ? 504 : 502,
        'La vérification des jetons est indisponible pour le moment.',
      );
    }
  }
}

/** fetch, avec le x-request-id de la requête qui a besoin des clés. */
function lireAvecSuivi(
  adresse: string,
  options: RequestInit & { headers: Headers },
): Promise<Response> {
  const headers = new Headers(options.headers);
  const id = idRequeteCourante();
  if (id !== undefined) headers.set('x-request-id', id);
  return fetch(adresse, { ...options, headers });
}

/** Un jeton bien signé, mais sans l'identité promise par le contrat, ne vaut rien. */
function versIdentite({ sub, role }: JWTPayload): Identite | null {
  if (sub === undefined || !UUID.test(sub)) return null;
  if (role !== 'etudiant' && role !== 'enseignant') return null;
  return { id: sub, role };
}
