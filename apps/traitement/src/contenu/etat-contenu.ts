import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HealthIndicatorService } from '@nestjs/terminus';
import { idRequeteCourante } from '../commun/contexte-requete.js';
import { messageDe } from '../commun/message-erreur.js';
import type { Configuration } from '../config.js';

/** Plus court que les 5 s que Docker laisse à la sonde de traitement. */
const DELAI_MS = 3000;

/** Dit si le service contenu est prêt : sans lui, aucune demande ne peut aboutir. */
@Injectable()
export class EtatContenu {
  private readonly adresse: string;

  constructor(
    private readonly indicateurs: HealthIndicatorService,
    config: ConfigService<Configuration, true>,
  ) {
    this.adresse = `${config.get('CONTENU_URL', { infer: true })}/sante/pret`;
  }

  verifier() {
    return this.indicateurs.check('contenu').attempt(async () => {
      const id = idRequeteCourante();
      let reponse: Response;
      try {
        reponse = await fetch(this.adresse, {
          signal: AbortSignal.timeout(DELAI_MS),
          headers: id === undefined ? {} : { 'x-request-id': id },
        });
      } catch (erreur) {
        throw new Error(`contenu injoignable : ${messageDe(erreur)}`, {
          cause: erreur,
        });
      }
      // Le corps n'est pas lu : sans cela, la connexion resterait occupée.
      await reponse.body?.cancel();
      if (!reponse.ok) throw new Error(`contenu répond ${reponse.status}`);
    });
  }
}
