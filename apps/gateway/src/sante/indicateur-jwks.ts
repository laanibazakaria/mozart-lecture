import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HealthIndicatorService } from '@nestjs/terminus';
import { idRequeteCourante } from '../commun/contexte-requete.js';
import type { Configuration } from '../config.js';

const DELAI_MS = 3000;

/** Vérifie qu'auth publie au moins une clé : sans elle, aucun jeton ne peut être vérifié. */
@Injectable()
export class IndicateurJwks {
  constructor(
    private readonly indicateurs: HealthIndicatorService,
    private readonly config: ConfigService<Configuration, true>,
  ) {}

  verifier(cle: string) {
    return this.indicateurs.check(cle).attempt(async () => {
      const id = idRequeteCourante();
      const reponse = await fetch(
        this.config.get('JWKS_URL', { infer: true }),
        {
          headers: id === undefined ? {} : { 'x-request-id': id },
          redirect: 'manual',
          signal: AbortSignal.timeout(DELAI_MS),
        },
      );
      const corps: unknown = reponse.ok ? await reponse.json() : undefined;
      if (!contientUneCle(corps)) throw new Error('JWKS illisible ou vide');
    });
  }
}

function contientUneCle(corps: unknown): boolean {
  return (
    typeof corps === 'object' &&
    corps !== null &&
    'keys' in corps &&
    Array.isArray(corps.keys) &&
    corps.keys.length > 0
  );
}
