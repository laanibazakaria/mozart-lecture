import { randomUUID } from 'node:crypto';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { configurerApplication } from '../src/application.js';
import { lireConfiguration, type Configuration } from '../src/config.js';
import { CleJwt } from '../src/jetons/cle-jwt.entity.js';
import { JetonsModule } from '../src/jetons/jetons.module.js';
import { Utilisateur } from '../src/utilisateurs/utilisateur.entity.js';
import { UtilisateursModule } from '../src/utilisateurs/utilisateurs.module.js';

const CONFIGURATION = lireConfiguration({
  PGPASSWORD: 'sans-objet',
  ENSEIGNANT_EMAIL: 'Prof@Mozart.local',
  ENSEIGNANT_MOT_DE_PASSE: 'mot-de-passe-prof',
});

@Global()
@Module({
  providers: [
    {
      provide: ConfigService,
      useValue: { get: (nom: keyof Configuration) => CONFIGURATION[nom] },
    },
  ],
  exports: [ConfigService],
})
class ConfigEssai {}

/** Table utilisateurs en mémoire, avec la contrainte d'unicité de la vraie. */
export class TableUtilisateurs {
  readonly lignes: Utilisateur[] = [];

  create(champs: Partial<Utilisateur>): Utilisateur {
    return Object.assign(new Utilisateur(), champs);
  }

  async save(u: Utilisateur): Promise<Utilisateur> {
    if (this.lignes.some((l) => l.email === u.email)) {
      const cause = Object.assign(new Error('duplicate key'), {
        code: '23505',
        constraint: 'uq_utilisateurs_email',
      });
      throw new QueryFailedError('INSERT', [], cause);
    }
    const ligne = Object.assign(u, { id: randomUUID(), creeLe: new Date() });
    this.lignes.push(ligne);
    return ligne;
  }

  async findOneBy(critere: Partial<Utilisateur>): Promise<Utilisateur | null> {
    const [[cle, valeur]] = Object.entries(critere);
    return (
      this.lignes.find((l) => l[cle as keyof Utilisateur] === valeur) ?? null
    );
  }

  findOne({
    where,
  }: {
    where: Partial<Utilisateur>;
  }): Promise<Utilisateur | null> {
    return this.findOneBy(where);
  }
}

/** Table cles_jwt en mémoire. Le verrou de PostgreSQL se vérifie avec la vraie base. */
export class TableCles {
  readonly lignes: CleJwt[] = [];

  readonly manager = {
    transaction: <T>(action: (transaction: object) => Promise<T>) =>
      action({ query: async () => [], getRepository: () => this }),
  };

  create(champs: Partial<CleJwt>): CleJwt {
    return Object.assign(new CleJwt(), champs);
  }

  async insert(cle: CleJwt): Promise<void> {
    this.lignes.push(cle);
  }

  async find(): Promise<CleJwt[]> {
    return this.lignes;
  }
}

/** Démarre le service, routes et réglages réels, sur des tables en mémoire. */
export async function demarrer(
  utilisateurs: TableUtilisateurs,
  cles = new TableCles(),
): Promise<NestExpressApplication> {
  const module = await Test.createTestingModule({
    imports: [ConfigEssai, UtilisateursModule, JetonsModule],
  })
    .overrideProvider(getRepositoryToken(Utilisateur))
    .useValue(utilisateurs)
    .overrideProvider(getRepositoryToken(CleJwt))
    .useValue(cles)
    .compile();
  const app = module.createNestApplication<NestExpressApplication>({
    logger: false,
  });
  configurerApplication(app);
  return app.init();
}
