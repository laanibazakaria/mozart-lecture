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
import {
  lireRequeteSoumise,
  TOPIC_REQUETES_SOUMISES,
} from '../contrats/evenements.js';
import { MESSAGES } from '../traitement/erreurs.js';
import { TraitementService } from '../traitement/traitement.service.js';
import { PublicationStatuts } from './publication-statuts.js';
import { avecSignesDeVie } from './signes-de-vie.js';

@Controller()
export class DemandesConsommateur {
  private readonly journal = new Logger(DemandesConsommateur.name);

  constructor(
    private readonly traitement: TraitementService,
    private readonly statuts: PublicationStatuts,
  ) {}

  /**
   * requete.soumise, groupe « traitement », une demande à la fois. L'offset n'est validé
   * qu'après la publication du statut final : si le service meurt ou si Kafka refuse le statut,
   * le message est relu. C'est sans risque : contenu garde un seul résultat par demande.
   */
  @EventPattern<string>(TOPIC_REQUETES_SOUMISES)
  demandeRecue(
    @Payload() message: unknown,
    @Ctx() contexte: KafkaContext,
  ): Promise<void> {
    const candidats = [
      contexte.getMessage().headers?.['x-request-id'],
      (message as { correlationId?: unknown } | null)?.correlationId,
    ];
    return avecIdRequete(candidats, async () => {
      try {
        await avecSignesDeVie(
          contexte.getHeartbeat(),
          (erreur) =>
            this.journal.warn(
              `Signe de vie refusé par Kafka, la demande continue : ${messageDe(erreur)}`,
            ),
          () => this.traiter(message, positionDe(contexte)),
        );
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

  private async traiter(message: unknown, position: string): Promise<void> {
    const demande = lireRequeteSoumise(message);
    if ('refus' in demande) {
      const { refus, requeteId } = demande;
      this.journal.warn(`Message refusé (${position}) : ${refus}`);
      if (requeteId !== null) {
        // Sans cela, la demande resterait « en attente » pour toujours.
        await this.statuts.final(requeteId, {
          statut: 'echec',
          erreur: MESSAGES.demandeIllisible,
        });
      }
      return;
    }
    await this.statuts.enCours(demande.requeteId);
    const issue = await this.traitement.traiter(demande);
    await this.statuts.final(demande.requeteId, issue);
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
