import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configurerApplication } from './application.js';
import { JournalJson } from './commun/journal-json.js';
import type { Configuration } from './config.js';

// Configuration invalide ou MongoDB injoignable : NestJS journalise la cause, puis arrête
// le processus avec un code d'erreur. Kafka, lui, n'est joint qu'au premier import.
const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  logger: new JournalJson(),
});
const config = app.get<ConfigService<Configuration, true>>(ConfigService);
configurerApplication(app, config.get('TAILLE_MAX_FICHIER', { infer: true }));
app.enableShutdownHooks();

const port = config.get('PORT', { infer: true });
await app.listen(port);
new Logger('Demarrage').log(`contenu écoute sur le port ${port}`);
