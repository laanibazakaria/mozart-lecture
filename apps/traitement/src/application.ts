import type { NestExpressApplication } from '@nestjs/platform-express';
import { suivreRequete } from './commun/contexte-requete.js';
import { FiltreProblemes } from './commun/filtre-problemes.js';

/**
 * Réglages HTTP communs au service (main.ts) et à ses tests de bout en bout. Les sondes de
 * santé ne reçoivent aucun corps : pas de validation ici.
 */
export function configurerApplication(app: NestExpressApplication): void {
  app.disable('x-powered-by');
  app.use(suivreRequete);
  app.useGlobalFilters(new FiltreProblemes());
}
