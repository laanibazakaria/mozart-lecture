import { randomUUID } from 'node:crypto';
import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  exportJWK,
  exportPKCS8,
  generateKeyPair,
  importPKCS8,
  type CryptoKey,
  type JWK,
} from 'jose';
import type { Repository } from 'typeorm';
import { CleJwt } from './cle-jwt.entity.js';

export const ALGORITHME = 'RS256';

/** Numéro du verrou PostgreSQL qui protège la création de la clé ; propre à la base auth. */
const VERROU_CREATION = 3101;

interface CleDeSignature {
  kid: string;
  privee: CryptoKey;
}

/** La paire de clés du service : créée au premier démarrage, relue aux suivants. */
@Injectable()
export class ClesService implements OnModuleInit {
  private readonly journal = new Logger(ClesService.name);
  private signature: CleDeSignature;

  constructor(
    @InjectRepository(CleJwt) private readonly cles: Repository<CleJwt>,
  ) {}

  async onModuleInit(): Promise<void> {
    const cle = await this.lireOuCreer();
    this.signature = {
      kid: cle.kid,
      privee: await importPKCS8(cle.clePrivee, ALGORITHME),
    };
  }

  cleDeSignature(): CleDeSignature {
    return this.signature;
  }

  /** Clés publiques, au format JWKS. Relues en base : une autre instance a pu en ajouter. */
  async jwks(): Promise<{ keys: JWK[] }> {
    const cles = await this.cles.find({ order: { creeLe: 'DESC' } });
    return {
      keys: cles.map(({ kid, clePublique: { kty, n, e } }) => ({
        // Champs nommés un à un : un champ privé ne peut pas sortir d'ici.
        kty,
        n,
        e,
        kid,
        alg: ALGORITHME,
        use: 'sig',
      })),
    };
  }

  /**
   * Le verrou est rendu à la fin de la transaction. Deux instances qui démarrent ensemble
   * passent donc l'une après l'autre : la seconde trouve la clé de la première.
   */
  private lireOuCreer(): Promise<CleJwt> {
    return this.cles.manager.transaction(async (transaction) => {
      await transaction.query('SELECT pg_advisory_xact_lock($1)', [
        VERROU_CREATION,
      ]);
      const cles = transaction.getRepository(CleJwt);
      const [existante] = await cles.find({
        select: { kid: true, clePrivee: true },
        order: { creeLe: 'DESC' },
        take: 1,
      });
      if (existante) {
        this.journal.log(`Clé de signature ${existante.kid} relue.`);
        return existante;
      }

      const { publicKey, privateKey } = await generateKeyPair(ALGORITHME, {
        modulusLength: 2048,
        extractable: true,
      });
      const nouvelle = cles.create({
        kid: randomUUID(),
        clePrivee: await exportPKCS8(privateKey),
        clePublique: await exportJWK(publicKey),
      });
      await cles.insert(nouvelle);
      this.journal.log(`Clé de signature ${nouvelle.kid} créée.`);
      return nouvelle;
    });
  }
}
