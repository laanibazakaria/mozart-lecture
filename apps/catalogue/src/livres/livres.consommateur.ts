import { Controller, Logger } from '@nestjs/common';
import {
  Ctx,
  EventPattern,
  KafkaContext,
  KafkaRetriableException,
  Payload,
} from '@nestjs/microservices';
import { avecIdRequete } from '../commun/contexte-requete.js';
import {
  lireContenuImporte,
  TOPIC_CONTENU_IMPORTE,
  type ContenuImporte,
} from '../contrats/contenu-importe.js';
import { LivresService } from './livres.service.js';

/** Attente avant chaque nouvel essai, quand la base ne répond pas. */
const ATTENTES_MS = [1000, 2000, 4000];
const DELAI_MAX_MS = 5000;

@Controller()
export class LivresConsommateur {
  private readonly journal = new Logger(LivresConsommateur.name);

  constructor(private readonly livres: LivresService) {}

  /**
   * L'offset n'est validé qu'après le traitement, ou après le refus d'un message qui ne
   * sera jamais valable. En cas de panne, l'erreur remonte à KafkaJS, qui relit le message.
   */
  @EventPattern<string>(TOPIC_CONTENU_IMPORTE)
  contenuImporte(
    @Payload() message: unknown,
    @Ctx() contexte: KafkaContext,
  ): Promise<void> {
    const candidats = [
      contexte.getMessage().headers?.['x-request-id'],
      (message as { correlationId?: unknown } | null)?.correlationId,
    ];
    return avecIdRequete(candidats, async () => {
      try {
        const evenement = lireContenuImporte(message);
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

  private async appliquer(
    evenement: ContenuImporte,
    contexte: KafkaContext,
  ): Promise<void> {
    const { id, livreId, nbChapitres, nbMots } = evenement;
    const issue = await this.avecReprises(
      () => this.livres.appliquerImport(evenement),
      contexte.getHeartbeat(),
    );
    if (issue === 'inconnu') {
      this.journal.warn(`Livre ${livreId} inconnu : événement ${id} ignoré`);
    } else if (issue === 'deja-traite') {
      this.journal.log(`Événement ${id} déjà traité : livre inchangé`);
    } else {
      this.journal.log(
        `Livre ${livreId} disponible : ${nbChapitres} chapitres, ${nbMots} mots (événement ${id})`,
      );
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

const messageDe = (erreur: unknown): string =>
  erreur instanceof Error ? erreur.message : 'cause inconnue';

const positionDe = (contexte: KafkaContext): string =>
  `partition ${contexte.getPartition()}, offset ${contexte.getMessage().offset}`;
