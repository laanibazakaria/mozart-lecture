import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { suivreRequete } from './commun/contexte-requete.js';
import { FiltreProblemes } from './commun/filtre-problemes.js';
import { problemeDeValidation } from './commun/probleme.js';

/**
 * Réglages HTTP communs au service (main.ts) et à ses tests de bout en bout.
 * tailleMaxJson : un résumé reçu de traitement peut dépasser les 100 ko par défaut
 * d'Express ; il reste plus court que le texte importé, d'où la même limite.
 */
export function configurerApplication(
  app: NestExpressApplication,
  tailleMaxJson: number,
): void {
  app.disable('x-powered-by');
  // Avant la lecture du corps : une erreur de JSON porte aussi son x-request-id.
  app.use(suivreRequete);
  app.useBodyParser('json', { limit: tailleMaxJson });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      stopAtFirstError: true,
      exceptionFactory: problemeDeValidation,
    }),
  );
  app.useGlobalFilters(new FiltreProblemes());
}
