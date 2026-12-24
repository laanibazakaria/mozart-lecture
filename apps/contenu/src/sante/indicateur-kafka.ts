import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HealthIndicatorService } from '@nestjs/terminus';
import { Kafka, logLevel, type Admin } from 'kafkajs';
import type { Configuration } from '../config.js';
import { TOPIC_CONTENU_IMPORTE } from '../contrats/contenu.js';

const DELAI_MS = 2000;

/**
 * Vérifie que le broker répond et que le topic du contrat existe : sans lui, aucun import
 * ne peut être annoncé au catalogue. Une connexion d'administration est gardée ouverte
 * entre deux vérifications, et refaite après un échec.
 */
@Injectable()
export class IndicateurKafka implements OnModuleDestroy {
  private admin: Admin | undefined;

  constructor(
    private readonly indicateurs: HealthIndicatorService,
    private readonly config: ConfigService<Configuration, true>,
  ) {}

  verifier(cle: string) {
    return this.indicateurs.check(cle).attempt(async () => {
      try {
        const topics = await avecDelai(this.lireTopics(), DELAI_MS);
        if (!topics.includes(TOPIC_CONTENU_IMPORTE)) {
          throw new Error(`topic ${TOPIC_CONTENU_IMPORTE} absent`);
        }
      } catch (erreur) {
        await this.fermer();
        throw erreur;
      }
    });
  }

  private async lireTopics(): Promise<string[]> {
    if (!this.admin) {
      const admin = new Kafka({
        clientId: 'contenu-sante',
        brokers: this.config.get('KAFKA_BROKERS', { infer: true }),
        connectionTimeout: DELAI_MS,
        retry: { retries: 0 },
        // Les échecs passent par /sante/pret : inutile de les journaliser deux fois.
        logLevel: logLevel.NOTHING,
      }).admin();
      await admin.connect();
      this.admin = admin;
    }
    return this.admin.listTopics();
  }

  private async fermer(): Promise<void> {
    const admin = this.admin;
    this.admin = undefined;
    await admin?.disconnect().catch(() => undefined);
  }

  async onModuleDestroy(): Promise<void> {
    await this.fermer();
  }
}

function avecDelai<T>(promesse: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promesse,
    new Promise<never>((_, rejeter) =>
      setTimeout(
        () => rejeter(new Error(`pas de réponse en ${ms} ms`)),
        ms,
      ).unref(),
    ),
  ]);
}
