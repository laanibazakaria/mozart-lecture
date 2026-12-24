import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configurerApplication } from './application.js';
import { JournalJson } from './commun/journal-json.js';
import type { Configuration } from './config.js';
import { EtatKafka } from './kafka/etat-kafka.js';
import { ServeurKafka } from './kafka/serveur-kafka.js';

// Configuration invalide ou base injoignable : NestJS journalise la cause, puis arrête
// le processus avec un code d'erreur.
const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  logger: new JournalJson(),
});
configurerApplication(app);
app.enableShutdownHooks();

const config = app.get<ConfigService<Configuration, true>>(ConfigService);
const journal = new Logger('Demarrage');

// KafkaJS ne relancera plus le consommateur : le service s'arrête, et Docker le relance.
const arreter = () => {
  journal.fatal('Consommateur Kafka arrêté définitivement : arrêt du service');
  setTimeout(() => process.exit(1), 5000).unref();
  void app.close().finally(() => process.exit(1));
};
app.connectMicroservice({
  strategy: new ServeurKafka(
    config.get('KAFKA_BROKERS', { infer: true }),
    (consommateur) => app.get(EtatKafka).suivre(consommateur, arreter),
  ),
});
try {
  await app.startAllMicroservices();
} catch (erreur) {
  journal.fatal(
    `Kafka injoignable, ou topic absent : arrêt du service. ${erreur instanceof Error ? erreur.message : ''}`,
  );
  process.exit(1);
}

const port = config.get('PORT', { infer: true });
await app.listen(port);
journal.log(`catalogue écoute sur le port ${port}`);
