import { HttpException, type ValidationError } from '@nestjs/common';

/**
 * Erreur destinée au client : son détail, en français, est renvoyé tel quel.
 * Le détail de toute autre erreur est remplacé par une phrase générale.
 */
export class Probleme extends HttpException {
  constructor(
    statut: number,
    readonly detail: string,
  ) {
    super(detail, statut);
  }
}

/** Traduit les erreurs du ValidationPipe en un 400, sans citer les valeurs reçues. */
export function problemeDeValidation(erreurs: ValidationError[]): Probleme {
  const messages = erreurs.flatMap(({ property, constraints = {} }) =>
    Object.entries(constraints).map(([regle, message]) =>
      regle === 'whitelistValidation'
        ? `« ${property} » : champ inconnu.`
        : message,
    ),
  );
  return new Probleme(400, messages.join(' ') || 'Le corps est invalide.');
}
