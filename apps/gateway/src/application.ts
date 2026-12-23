import type { NestApplicationOptions } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { cheminDe, suivreRequete } from './commun/contexte-requete.js';
import { FiltreProblemes } from './commun/filtre-problemes.js';
import { repondreProbleme } from './commun/probleme.js';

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
  app.use(refuserAdresseMalEncodee);
  app.useGlobalFilters(new FiltreProblemes());
}

/** « %E0 » seul n'est pas décodable : NestJS répondrait 400, le contrat n'a pas cette adresse. */
function refuserAdresseMalEncodee(
  requete: Request,
  reponse: Response,
  suite: NextFunction,
): void {
  try {
    decodeURIComponent(cheminDe(requete));
  } catch {
    repondreProbleme(requete, reponse, 404);
    return;
  }
  suite();
}
