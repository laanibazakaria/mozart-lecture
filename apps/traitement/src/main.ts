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

const journal = new Logger('Demarrage');

async function demarrer(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new JournalJson(),
    // Aucune route ne lit de corps.
    bodyParser: false,
    // Sinon, NestJS arrête le processus lui-même, avec un message parfois vide.
    abortOnError: false,
  });
  configurerApplication(app);
  app.enableShutdownHooks();

  const config = app.get<ConfigService<Configuration, true>>(ConfigService);
  const port = config.get('PORT', { infer: true });
  await app.listen(port);
  journal.log(`traitement écoute sur le port ${port} (sondes de santé)`);
}

// Configuration invalide, port déjà pris : le service s'arrête.
try {
  await demarrer();
} catch (erreur) {
  journal.fatal(`Démarrage impossible : ${messageDe(erreur)}`);
  process.exit(1);
}
