import { pipeline } from 'node:stream/promises';
import { Controller, Get, Headers, Logger, Param, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Probleme } from '../commun/probleme.js';
import { Utilisateur } from '../commun/utilisateur.decorator.js';
import { analyserPlage } from './plage.js';
import { ID_MONGO } from './resultats.service.js';
import { StockageAudio, TYPE_AUDIO } from './stockage-audio.js';

/** Audio en flux, avec les plages d'octets : le lecteur avance et recule sans tout charger. */
@Controller('api/v1/medias')
export class MediasController {
  private readonly journal = new Logger(MediasController.name);

  constructor(private readonly audios: StockageAudio) {}

  @Get(':id')
  async lire(
    @Utilisateur() _utilisateur: string,
    @Param('id') id: string,
    @Headers('range') range: string | undefined,
    @Res() reponse: Response,
  ): Promise<void> {
    const taille = ID_MONGO.test(id) ? await this.audios.taille(id) : null;
    if (taille === null) throw new Probleme(404, `Aucun média ${id}.`);

    reponse.setHeader('accept-ranges', 'bytes');
    const plage = analyserPlage(range, taille);
    if (plage.genre === 'impossible') {
      reponse.setHeader('content-range', `bytes */${taille}`);
      throw new Probleme(416, `Plage hors du fichier de ${taille} octets.`);
    }

    reponse.setHeader('content-type', TYPE_AUDIO);
    let [debut, fin] = [0, taille - 1];
    if (plage.genre === 'partiel') {
      ({ debut, fin } = plage);
      reponse
        .status(206)
        .setHeader('content-range', `bytes ${debut}-${fin}/${taille}`);
    } else {
      reponse.status(200);
    }
    reponse.setHeader('content-length', fin - debut + 1);
    if (taille === 0 || reponse.req.method === 'HEAD') {
      reponse.end();
      return;
    }

    // Le flux est transmis tel quel : le fichier n'est jamais chargé en mémoire.
    try {
      await pipeline(this.audios.ouvrir(id, debut, fin), reponse);
    } catch (erreur) {
      // Client parti en cours de lecture (le lecteur saute ailleurs) : rien d'anormal.
      if (reponse.req.destroyed) return;
      this.journal.error(
        `lecture du média ${id} interrompue`,
        erreur instanceof Error ? erreur.stack : undefined,
      );
      reponse.destroy();
    }
  }
}
