import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  IsNull,
  QueryFailedError,
  type DataSource,
  type EntityManager,
} from 'typeorm';
import {
  TOPIC_REQUETES_SOUMISES,
  type TypeRequete,
} from '../contrats/requete.js';
import type { StatutRecu } from '../contrats/requete-statut.js';
import { enveloppeSoumise } from './enveloppe.js';
import { MessageOutbox } from './message-outbox.entity.js';
import { Requete } from './requete.entity.js';
import { statutsPrecedents } from './transitions.js';

/** Ce qu'il faut pour enregistrer une demande. */
export interface NouvelleRequete {
  utilisateurId: string;
  livreId: string;
  chapitre: number;
  type: TypeRequete;
  cleIdempotence: string | null;
  /** x-request-id de la requête HTTP : correlationId du message. */
  xRequestId: string;
}

/** Une autre demande porte déjà cette clé, pour cet utilisateur (index ux_requetes_cle). */
export class CleDejaEmployee extends Error {}

/** Issue d'un statut reçu de traitement. */
export type IssueStatut = 'applique' | 'ignore' | 'inconnu';

/** Un message de l'outbox, prêt à partir. */
export interface MessageAPublier {
  id: string;
  topic: string;
  cle: string;
  valeur: string;
  xRequestId: string;
}

/** Les demandes, dont le nombre renvoyé par « Mes demandes ». */
export const LIMITE_LISTE = 50;

/**
 * Accès à la base « requetes ». Tout le SQL du service est ici : le service et ses tests
 * ne dépendent que de ces méthodes.
 */
@Injectable()
export class DepotRequetes {
  constructor(@InjectDataSource() private readonly base: DataSource) {}

  trouverParCle(utilisateurId: string, cle: string): Promise<Requete | null> {
    return this.base.getRepository(Requete).findOneBy({
      utilisateurId,
      cleIdempotence: cle,
    });
  }

  /**
   * La demande et son message requete.soumise, dans une seule transaction : ou les deux
   * sont écrits, ou aucun. Le message ne part pas d'ici : le relais de l'outbox le publie.
   */
  async creer(nouvelle: NouvelleRequete): Promise<Requete> {
    try {
      return await this.base.transaction(async (m) => {
        const requete = await this.insererRequete(m, nouvelle);
        const idMessage = randomUUID();
        await m.getRepository(MessageOutbox).insert({
          id: idMessage,
          topic: TOPIC_REQUETES_SOUMISES,
          cle: requete.id,
          valeur: enveloppeSoumise(requete, idMessage, nouvelle.xRequestId),
          xRequestId: nouvelle.xRequestId,
        });
        return requete;
      });
    } catch (erreur) {
      if (estViolation(erreur, 'ux_requetes_cle')) throw new CleDejaEmployee();
      throw erreur;
    }
  }

  private async insererRequete(
    m: EntityManager,
    n: NouvelleRequete,
  ): Promise<Requete> {
    const depot = m.getRepository(Requete);
    const { identifiers } = await depot.insert({
      utilisateurId: n.utilisateurId,
      livreId: n.livreId,
      chapitre: n.chapitre,
      type: n.type,
      cleIdempotence: n.cleIdempotence,
    });
    // Relue : l'identifiant, le statut et les dates viennent de PostgreSQL.
    return depot.findOneByOrFail({ id: identifiers[0].id as string });
  }

  /** Les plus récentes d'abord ; à date égale, l'ordre reste stable. */
  lister(utilisateurId: string): Promise<Requete[]> {
    return this.base.getRepository(Requete).find({
      where: { utilisateurId },
      order: { creeLe: 'DESC', id: 'DESC' },
      take: LIMITE_LISTE,
    });
  }

  /** La demande d'un autre utilisateur est introuvable, comme une demande inexistante. */
  trouver(id: string, utilisateurId: string): Promise<Requete | null> {
    return this.base.getRepository(Requete).findOneBy({ id, utilisateurId });
  }

  /**
   * Applique un statut s'il fait avancer la demande. La condition est dans l'UPDATE : deux
   * messages traités en même temps ne peuvent pas faire reculer la demande.
   */
  async appliquerStatut(recu: StatutRecu): Promise<IssueStatut> {
    const [, nombre] = (await this.base.query(
      `UPDATE requetes
          SET statut = $2, resultat_id = $3, erreur = $4, maj_le = now()
        WHERE id = $1 AND statut = ANY($5::text[])`,
      [
        recu.requeteId,
        recu.statut,
        recu.resultatId,
        recu.erreur,
        statutsPrecedents(recu.statut),
      ],
    )) as [unknown, number];
    if (nombre > 0) return 'applique';
    const existe = await this.base
      .getRepository(Requete)
      .existsBy({ id: recu.requeteId });
    return existe ? 'ignore' : 'inconnu';
  }

  /**
   * Prend jusqu'à « limite » messages en attente, dans l'ordre d'écriture, et les confie à
   * « publier », qui renvoie ceux qu'il a publiés ; ceux-là seuls sont marqués publiés.
   * SKIP LOCKED : deux instances du service ne prennent jamais les mêmes messages.
   */
  async publierEnAttente(
    limite: number,
    publier: (messages: MessageAPublier[]) => Promise<string[]>,
  ): Promise<number> {
    return this.base.transaction(async (m) => {
      const lignes = (await m.query(
        `SELECT id, topic, cle, valeur::text AS valeur, x_request_id
           FROM outbox
          WHERE publie_le IS NULL
          ORDER BY position
          LIMIT $1
          FOR UPDATE SKIP LOCKED`,
        [limite],
      )) as {
        id: string;
        topic: string;
        cle: string;
        valeur: string;
        x_request_id: string;
      }[];
      if (lignes.length === 0) return 0;
      const publies = await publier(
        lignes.map((l) => ({
          id: l.id,
          topic: l.topic,
          cle: l.cle,
          valeur: l.valeur,
          xRequestId: l.x_request_id,
        })),
      );
      if (publies.length > 0) {
        await m.query(
          'UPDATE outbox SET publie_le = now() WHERE id = ANY($1::uuid[])',
          [publies],
        );
      }
      return publies.length;
    });
  }

  /** Messages encore en attente : pour le journal du relais. */
  enAttente(): Promise<number> {
    return this.base
      .getRepository(MessageOutbox)
      .countBy({ publieLe: IsNull() });
  }
}

/** Vrai si l'erreur est la violation d'une contrainte unique précise. */
function estViolation(erreur: unknown, contrainte: string): boolean {
  if (!(erreur instanceof QueryFailedError)) return false;
  const pilote = erreur.driverError as { code?: unknown; constraint?: unknown };
  return pilote.code === '23505' && pilote.constraint === contrainte;
}
