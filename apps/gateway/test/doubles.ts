import {
  createServer,
  type IncomingMessage,
  type RequestListener,
} from 'node:http';
import type { AddressInfo } from 'node:net';
import { Global, Module, type LoggerService, type Type } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import {
  configurerApplication,
  OPTIONS_APPLICATION,
} from '../src/application.js';
import { lireConfiguration, type Configuration } from '../src/config.js';
import {
  IdentiteService,
  type Identite,
} from '../src/identite/identite.service.js';
import { RelaisModule } from '../src/relais/relais.module.js';
import { SanteModule } from '../src/sante/sante.module.js';

export interface FauxService {
  url: string;
  recues: IncomingMessage[];
  fermer(): Promise<void>;
}

/** Faux service HTTP, sur un port libre choisi par le système. */
export async function fauxService(
  repondre: RequestListener,
): Promise<FauxService> {
  const recues: IncomingMessage[] = [];
  const serveur = createServer((requete, reponse) => {
    recues.push(requete);
    repondre(requete, reponse);
  });
  await new Promise<void>((pret) => serveur.listen(0, '127.0.0.1', pret));
  const { port } = serveur.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    recues,
    fermer: () =>
      new Promise((ferme) => {
        serveur.close(() => ferme());
        serveur.closeAllConnections();
      }),
  };
}

/** Port 9 (discard) : personne n'y répond. Un test n'atteint ainsi jamais un vrai service. */
const NULLE_PART = 'http://127.0.0.1:9';

/** Démarre la passerelle, réglages réels, sans lire l'environnement ni le fichier .env. */
export async function demarrer(
  variables: Record<string, string>,
  {
    modules = [],
    journal,
    identite,
  }: {
    modules?: Type[];
    journal?: LoggerService;
    /** Utilisateur reconnu d'office, pour essayer le relais des routes réservées. */
    identite?: Identite;
  } = {},
): Promise<NestExpressApplication> {
  const configuration = lireConfiguration({
    AUTH_URL: NULLE_PART,
    CATALOGUE_URL: NULLE_PART,
    CONTENU_URL: NULLE_PART,
    REQUETES_URL: NULLE_PART,
    JWKS_URL: NULLE_PART,
    ...variables,
  });

  @Global()
  @Module({
    providers: [
      {
        provide: ConfigService,
        useValue: { get: (nom: keyof Configuration) => configuration[nom] },
      },
    ],
    exports: [ConfigService],
  })
  class ConfigEssai {}

  const essai = Test.createTestingModule({
    imports: [ConfigEssai, SanteModule, ...modules, RelaisModule],
  });
  if (identite) {
    essai
      .overrideProvider(IdentiteService)
      .useValue({ identifier: async () => identite });
  }
  const module = await essai.compile();
  const app = module.createNestApplication<NestExpressApplication>({
    ...OPTIONS_APPLICATION,
    logger: journal ?? false,
  });
  configurerApplication(app);
  return app.init();
}
