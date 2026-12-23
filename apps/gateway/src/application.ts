import type { NestApplicationOptions } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { suivreRequete } from './commun/contexte-requete.js';
import { FiltreProblemes } from './commun/filtre-problemes.js';

/**
 * Options de création, communes au service (main.ts) et à ses tests de bout en bout.
 * La passerelle ne lit aucun corps : un corps déjà lu ne pourrait plus être relayé en flux.
 */
export const OPTIONS_APPLICATION = {
  bodyParser: false,
} satisfies NestApplicationOptions;

/** Réglages HTTP communs au service et à ses tests de bout en bout. */
export function configurerApplication(app: NestExpressApplication): void {
  app.disable('x-powered-by');
  app.use(suivreRequete);
  app.useGlobalFilters(new FiltreProblemes());
}
