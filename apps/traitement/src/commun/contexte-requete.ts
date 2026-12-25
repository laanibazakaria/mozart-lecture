import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const FORMAT = /^[\w-]{1,128}$/;
const contexte = new AsyncLocalStorage<string>();
const journal = new Logger('Http');

/** x-request-id de la requête HTTP ou du message Kafka en cours ; undefined ailleurs. */
export const idRequeteCourante = (): string | undefined => contexte.getStore();

/** En-tête des appels HTTP sortants : le service appelé journalise le même identifiant. */
export function entetesSuivi(): Record<string, string> {
  const id = idRequeteCourante();
  return id === undefined ? {} : { 'x-request-id': id };
}

/**
 * Exécute une action hors HTTP (un message Kafka) avec le premier identifiant valide, ou un
 * nouveau : toutes ses lignes de journal le portent.
 */
export const avecIdRequete = <T>(candidats: unknown[], action: () => T): T =>
  contexte.run(candidats.find(estValide) ?? randomUUID(), action);

const estValide = (id: unknown): id is string =>
  typeof id === 'string' && FORMAT.test(id);

/**
 * Reprend le x-request-id du client s'il est valide, en crée un sinon, le renvoie dans la
 * réponse et le rend disponible à tout le code de la requête. Écrit une ligne de journal
 * par requête : ni corps, ni en-têtes, ni paramètres d'adresse, qui peuvent être secrets.
 */
export function suivreRequete(
  requete: Request,
  reponse: Response,
  suite: NextFunction,
): void {
  const recu = requete.get('x-request-id');
  const id = estValide(recu) ? recu : randomUUID();
  const debut = performance.now();
  const chemin = cheminDe(requete);
  reponse.setHeader('x-request-id', id);

  contexte.run(id, () => {
    // « close » plutôt que « finish » : une réponse coupée en route laisse aussi une trace.
    reponse.once('close', () => {
      const complete = reponse.writableFinished;
      // Docker interroge /sante toutes les 10 s : seuls ses échecs méritent une ligne.
      if (
        chemin.startsWith('/sante/') &&
        complete &&
        reponse.statusCode < 400
      ) {
        return;
      }
      const duree = Math.round(performance.now() - debut);
      const issue = complete ? `${reponse.statusCode}` : 'interrompue';
      contexte.run(id, () =>
        journal.log(`${requete.method} ${chemin} ${issue} ${duree} ms`),
      );
    });
    suite();
  });
}

/** Chemin demandé, sans ses paramètres. */
export const cheminDe = (requete: Request): string =>
  requete.originalUrl.split('?', 1)[0];
