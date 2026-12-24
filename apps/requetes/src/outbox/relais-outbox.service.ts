import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ClientKafkaProxy } from '@nestjs/microservices';
import { lastValueFrom, timeout } from 'rxjs';
import { avecIdRequete } from '../commun/contexte-requete.js';
import { messageDe } from '../commun/message-erreur.js';
import type { Configuration } from '../config.js';
import {
  DepotRequetes,
  type MessageAPublier,
} from '../requetes/depot-requetes.js';
import { publierDansLOrdre } from './publier-dans-l-ordre.js';

export const CLIENT_KAFKA = Symbol('CLIENT_KAFKA');

/** Messages pris à chaque passage ; les suivants attendent le passage d'après. */
const LOT = 100;
/** Au-delà, un envoi est un échec : le message reste en attente. */
const DELAI_ENVOI_MS = 5000;

/**
 * Le relais de l'outbox : toutes les OUTBOX_INTERVALLE_MS, il publie dans l'ordre les
 * messages en attente, avec leur clé et leur en-tête x-request-id, puis les marque publiés.
 * Si Kafka ou la base ne répondent pas, les messages restent en attente pour le passage
 * suivant. Un message publié dont le marquage échoue repartira : le contrat l'accepte.
 */
@Injectable()
export class RelaisOutbox
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly journal = new Logger(RelaisOutbox.name);
  private readonly intervalle: number;
  private minuteur: NodeJS.Timeout | undefined;
  private passage: Promise<void> | undefined;
  private arrete = false;
  /** Le dernier passage a échoué : on le dit une fois, puis on dit le retour à la normale. */
  private enPanne = false;

  constructor(
    private readonly depot: DepotRequetes,
    @Inject(CLIENT_KAFKA) private readonly kafka: ClientKafkaProxy,
    config: ConfigService<Configuration, true>,
  ) {
    this.intervalle = config.get('OUTBOX_INTERVALLE_MS', { infer: true });
  }

  onApplicationBootstrap(): void {
    this.planifier();
  }

  async onApplicationShutdown(): Promise<void> {
    this.arrete = true;
    clearTimeout(this.minuteur);
    // Un passage en cours se termine : ses messages publiés sont marqués.
    await this.passage;
    await this.kafka.close();
  }

  /** Un passage après l'autre, jamais deux à la fois. */
  private planifier(): void {
    if (this.arrete) return;
    this.minuteur = setTimeout(() => {
      this.passage = this.publier().finally(() => this.planifier());
    }, this.intervalle);
  }

  /** Un passage : public pour les tests, qui n'attendent pas le minuteur. */
  async publier(): Promise<void> {
    let echec: string | undefined;
    try {
      const publies = await this.depot.publierEnAttente(LOT, (messages) =>
        publierDansLOrdre(
          messages,
          (m) => this.envoyer(m),
          (m, erreur) => {
            echec = `message ${m.id} non publié : ${messageDe(erreur)}`;
          },
        ),
      );
      if (publies > 0) {
        this.journal.log(`${publies} message(s) publié(s) depuis l'outbox`);
      }
    } catch (erreur) {
      echec = `base indisponible : ${messageDe(erreur)}`;
    }
    this.noterEtat(echec);
  }

  private async envoyer(message: MessageAPublier): Promise<void> {
    // Les lignes de journal de Kafka portent le x-request-id de la demande d'origine.
    await avecIdRequete([message.xRequestId], () =>
      lastValueFrom(
        this.kafka
          .emit(message.topic, {
            key: message.cle,
            value: message.valeur,
            headers: { 'x-request-id': message.xRequestId },
          })
          .pipe(timeout(DELAI_ENVOI_MS)),
        { defaultValue: undefined },
      ),
    );
  }

  private noterEtat(echec: string | undefined): void {
    if (echec !== undefined && !this.enPanne) {
      this.journal.warn(
        `Relais de l'outbox en attente (${echec}) ; nouvel essai toutes les ${this.intervalle} ms`,
      );
    } else if (echec === undefined && this.enPanne) {
      this.journal.log("Relais de l'outbox rétabli");
    }
    this.enPanne = echec !== undefined;
  }
}
