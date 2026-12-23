import type { ClientRequest } from 'node:http';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import {
  createProxyMiddleware,
  type RequestHandler,
} from 'http-proxy-middleware';
import { idRequeteCourante } from '../commun/contexte-requete.js';
import { repondreProbleme } from '../commun/probleme.js';
import type { Configuration } from '../config.js';
import type { NomService } from './routes.js';

/** Contrôles par délai : un 504 part donc avec un dixième de retard au plus. */
const CONTROLES_PAR_DELAI = 10;

/** Le service est resté muet trop longtemps. */
class DelaiDepasse extends Error {}

/** Relaie les requêtes vers les services, corps et réponses en flux. */
@Injectable()
export class RelaisService {
  private readonly journal = new Logger(RelaisService.name);
  private readonly delaiMs: number;
  private readonly relais: Record<
    NomService,
    RequestHandler<Request, Response>
  >;

  constructor(config: ConfigService<Configuration, true>) {
    this.delaiMs = config.get('DELAI_SERVICE_MS', { infer: true });
    this.relais = {
      auth: this.creer('auth', config.get('AUTH_URL', { infer: true })),
      catalogue: this.creer(
        'catalogue',
        config.get('CATALOGUE_URL', { infer: true }),
      ),
      contenu: this.creer(
        'contenu',
        config.get('CONTENU_URL', { infer: true }),
      ),
      requetes: this.creer(
        'requetes',
        config.get('REQUETES_URL', { infer: true }),
      ),
    };
  }

  /** Transmet la requête au service ; la promesse se termine avec la réponse. */
  async relayer(
    service: NomService,
    requete: Request,
    reponse: Response,
  ): Promise<void> {
    preparerEntetes(requete);
    await this.relais[service](requete, reponse, (erreur) =>
      // La bibliothèque n'appelle la suite que si elle a renoncé à relayer.
      this.signalerEchec(service, erreur, requete, reponse),
    );
  }

  private creer(
    service: NomService,
    adresse: string,
  ): RequestHandler<Request, Response> {
    return createProxyMiddleware<Request, Response>({
      target: adresse,
      changeOrigin: true,
      on: {
        proxyReq: (envoi, requete) => this.surveiller(envoi, requete),
        // Remplace la réponse en texte de la bibliothèque.
        error: (erreur, requete, reponse) => {
          if ('writeHead' in reponse) {
            this.signalerEchec(service, erreur, requete, reponse);
          }
        },
        proxyRes: ({ headers }, _, reponse) => {
          // La passerelle a déjà posé le sien dans la réponse.
          delete headers['x-request-id'];
          // La connexion du client dépend de lui, pas de celle du service.
          headers.connection = reponse.shouldKeepAlive ? 'keep-alive' : 'close';
        },
      },
    });
  }

  /**
   * Abandonne si rien n'avance pendant le délai. Un envoi lent mais actif continue, et la
   * surveillance cesse dès que la réponse commence : un audio peut durer.
   */
  private surveiller(envoi: ClientRequest, { socket }: Request): void {
    let lus = socket.bytesRead;
    let controlesSansProgres = 0;
    const minuterie = setInterval(() => {
      if (socket.bytesRead > lus) {
        lus = socket.bytesRead;
        controlesSansProgres = 0;
        return;
      }
      controlesSansProgres += 1;
      if (controlesSansProgres >= CONTROLES_PAR_DELAI) {
        envoi.destroy(new DelaiDepasse(`aucune réponse en ${this.delaiMs} ms`));
      }
    }, this.delaiMs / CONTROLES_PAR_DELAI);
    const arreter = () => clearInterval(minuterie);
    envoi.once('response', arreter).once('close', arreter);
  }

  private signalerEchec(
    service: NomService,
    erreur: unknown,
    requete: Request,
    reponse: Response,
  ): void {
    const cause =
      erreur instanceof Error
        ? 'code' in erreur
          ? String(erreur.code)
          : erreur.message
        : 'cause inconnue';
    this.journal.warn(`Échec du relais vers ${service} : ${cause}`);
    repondreProbleme(
      requete,
      reponse,
      erreur instanceof DelaiDepasse ? 504 : 502,
    );
  }
}

/**
 * En-têtes transmis au service. Ils sont réglés sur la requête, avant le relais : aucun
 * événement de la bibliothèque n'est nécessaire, donc aucun cas ne peut y échapper.
 */
function preparerEntetes({ headers }: Request): void {
  headers['x-request-id'] = idRequeteCourante();
  // L'identité vérifiée suffit aux services : le jeton s'arrête ici.
  delete headers.authorization;
  // Node.js a déjà répondu « 100 Continue » au client.
  delete headers.expect;
  // Propres à la connexion du client (RFC 9110, 7.6.1) : ils ne se relaient pas.
  delete headers.connection;
  delete headers.upgrade;
}
