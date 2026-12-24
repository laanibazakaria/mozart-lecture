import { Controller, Logger } from '@nestjs/common';
import {
  Ctx,
  EventPattern,
  KafkaContext,
  KafkaRetriableException,
  Payload,
} from '@nestjs/microservices';
import { avecIdRequete } from '../commun/contexte-requete.js';
import { messageDe } from '../commun/message-erreur.js';
import { TOPIC_REQUETES_STATUTS } from '../contrats/requete.js';
import {
  lireRequeteStatut,
  type StatutRecu,
} from '../contrats/requete-statut.js';
import { RequetesService } from './requetes.service.js';

/** Attente avant chaque nouvel essai, quand la base ne répond pas. */
const ATTENTES_MS = [1000, 2000, 4000];
const DELAI_MAX_MS = 5000;

@Controller()
export class StatutsConsommateur {
  private readonly journal = new Logger(StatutsConsommateur.name);

  constructor(private readonly requetes: RequetesService) {}

  /**
   * requete.statut, groupe « requetes ». L'offset n'est validé qu'après le traitement, ou
   * après le refus d'un message qui ne sera jamais valable. En cas de panne, l'erreur
   * remonte à KafkaJS, qui relit le message.
   */
  @EventPattern<string>(TOPIC_REQUETES_STATUTS)
  statutRecu(
    @Payload() message: unknown,
    @Ctx() contexte: KafkaContext,
  ): Promise<void> {
    const candidats = [
      contexte.getMessage().headers?.['x-request-id'],
      (message as { correlationId?: unknown } | null)?.correlationId,
    ];
    return avecIdRequete(candidats, async () => {
      try {
        const evenement = lireRequeteStatut(message);
        if (typeof evenement === 'string') {
          this.journal.warn(
            `Message ignoré (${positionDe(contexte)}) : ${evenement}`,
          );
        } else {
          await this.appliquer(evenement, contexte);
        }
        await contexte.getConsumer().commitOffsets([
          {
            topic: contexte.getTopic(),
            partition: contexte.getPartition(),
            offset: (BigInt(contexte.getMessage().offset) + 1n).toString(),
          },
        ]);
      } catch (erreur) {
        this.journal.error(
          `Message à relire (${positionDe(contexte)}) : ${messageDe(erreur)}`,
        );
        throw aRelire(erreur);
      }
    });
  }

  /**
   * Un statut qui ne fait pas avancer la demande (déjà atteint, ou plus ancien) est ignoré :
   * c'est ce qui rend le traitement idempotent, message relu compris.
   */
  private async appliquer(
    evenement: StatutRecu,
    contexte: KafkaContext,
  ): Promise<void> {
    const { id, requeteId, statut } = evenement;
    const issue = await this.avecReprises(
      () => this.requetes.appliquerStatut(evenement),
      contexte.getHeartbeat(),
    );
    if (issue === 'inconnu') {
      this.journal.warn(
        `Demande ${requeteId} inconnue : statut ${statut} ignoré (message ${id})`,
      );
    } else if (issue === 'ignore') {
      this.journal.log(
        `Demande ${requeteId} déjà au-delà de ${statut} : statut ignoré (message ${id})`,
      );
    } else {
      this.journal.log(`Demande ${requeteId} : ${statut} (message ${id})`);
    }
  }

  /** Un essai, puis trois autres après 1, 2 et 4 s. */
  private async avecReprises<T>(
    action: () => Promise<T>,
    signeDeVie: () => Promise<void>,
  ): Promise<T> {
    for (const attente of ATTENTES_MS) {
      // Sans signe de vie pendant 30 s, Kafka exclurait ce consommateur du groupe.
      await signeDeVie();
      try {
        return await avecDelai(action());
      } catch (erreur) {
        this.journal.warn(
          `Base indisponible, nouvel essai dans ${attente} ms : ${messageDe(erreur)}`,
        );
        await attendre(attente);
      }
    }
    await signeDeVie();
    return avecDelai(action());
  }
}

const attendre = (ms: number): Promise<void> =>
  new Promise((suite) => {
    setTimeout(suite, ms);
  });

/** Une base figée ne doit pas bloquer la partition. L'écriture est idempotente. */
async function avecDelai<T>(action: Promise<T>): Promise<T> {
  let minuteur: NodeJS.Timeout | undefined;
  const delai = new Promise<never>((_, refuser) => {
    minuteur = setTimeout(
      () => refuser(new Error(`pas de réponse en ${DELAI_MAX_MS} ms`)),
      DELAI_MAX_MS,
    );
  });
  try {
    return await Promise.race([action, delai]);
  } finally {
    clearTimeout(minuteur);
  }
}

/**
 * Erreur que Nest transmet telle quelle, et que KafkaJS réessaie toujours : sinon, il en
 * jugerait certaines définitives et arrêterait le consommateur. « type » lui dit de
 * rejoindre le groupe s'il en a été exclu.
 */
function aRelire(erreur: unknown): KafkaRetriableException {
  const { type, cause } = erreur as { type?: unknown; cause?: unknown };
  return Object.assign(new KafkaRetriableException(messageDe(erreur)), {
    type: type ?? (cause as { type?: unknown } | undefined)?.type,
  });
}

const positionDe = (contexte: KafkaContext): string =>
  `partition ${contexte.getPartition()}, offset ${contexte.getMessage().offset}`;
