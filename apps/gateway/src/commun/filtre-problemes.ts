import {
  Catch,
  HttpException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Probleme, repondreProbleme } from './probleme.js';

/** Renvoie toute erreur au format Problem Details (RFC 9457), sans message interne. */
@Catch()
export class FiltreProblemes implements ExceptionFilter {
  private readonly journal = new Logger(FiltreProblemes.name);

  catch(erreur: unknown, hote: ArgumentsHost): void {
    const http = hote.switchToHttp();
    const statut = statutDe(erreur);
    if (statut === 500) {
      this.journal.error(
        'Erreur inattendue',
        erreur instanceof Error ? erreur.stack : undefined,
      );
    }
    repondreProbleme(
      http.getRequest<Request>(),
      http.getResponse<Response>(),
      statut,
      erreur instanceof Probleme ? erreur.detail : undefined,
    );
  }
}

function statutDe(erreur: unknown): number {
  if (erreur instanceof HttpException) return erreur.getStatus();
  // Erreurs d'Express : elles portent leur statut 4xx.
  if (erreur instanceof Error && 'status' in erreur) {
    const { status } = erreur;
    if (typeof status === 'number' && status >= 400 && status < 500) {
      return status;
    }
  }
  return 500;
}
