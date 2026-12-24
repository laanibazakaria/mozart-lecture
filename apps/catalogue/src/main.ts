import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configurerApplication } from './application.js';
import { JournalJson } from './commun/journal-json.js';
import { messageDe } from './commun/message-erreur.js';
import type { Configuration } from './config.js';
import { EtatKafka } from './kafka/etat-kafka.js';
import { ServeurKafka } from './kafka/serveur-kafka.js';

const journal = new Logger('Demarrage');

async function demarrer(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new JournalJson(),
    // Sinon, NestJS arrête le processus lui-même, avec un message parfois vide.
    abortOnError: false,
  });
  configurerApplication(app);
  app.enableShutdownHooks();
  const config = app.get<ConfigService<Configuration, true>>(ConfigService);

  // KafkaJS ne relancera plus le consommateur : le service s'arrête, et Docker le relance.
  const arreter = () => {
    journal.fatal(
      'Consommateur Kafka arrêté définitivement : arrêt du service',
    );
    setTimeout(() => process.exit(1), 5000).unref();
    void app.close().finally(() => process.exit(1));
  };
  const brokers = config.get('KAFKA_BROKERS', { infer: true });
  app.connectMicroservice({
    strategy: new ServeurKafka(brokers, (consommateur) =>
      app.get(EtatKafka).suivre(consommateur, arreter),
    ),
  });
  try {
    await app.startAllMicroservices();
  } catch (erreur) {
    // Avec « localhost », KafkaJS perd la cause : l'adresse, elle, est toujours citée.
    throw new Error(
      `Kafka injoignable (${brokers.join(', ')}), ou topic absent : ${messageDe(erreur)}`,
      { cause: erreur },
    );
  }

  const port = config.get('PORT', { infer: true });
  await app.listen(port);
  journal.log(`catalogue écoute sur le port ${port}`);
}

// Configuration invalide, base ou Kafka injoignable, port déjà pris : le service s'arrête.
try {
  await demarrer();
} catch (erreur) {
  journal.fatal(`Démarrage impossible : ${messageDe(erreur)}`);
  process.exit(1);
}
