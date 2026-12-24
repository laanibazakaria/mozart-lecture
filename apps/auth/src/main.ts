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
    // Sinon, NestJS arrête le processus lui-même, avec un message parfois vide.
    abortOnError: false,
  });
  configurerApplication(app);
  app.enableShutdownHooks();

  const config = app.get<ConfigService<Configuration, true>>(ConfigService);
  const port = config.get('PORT', { infer: true });
  await app.listen(port);
  journal.log(`auth écoute sur le port ${port}`);
}

// Configuration invalide, base injoignable, port déjà pris : le service s'arrête.
try {
  await demarrer();
} catch (erreur) {
  journal.fatal(`Démarrage impossible : ${messageDe(erreur)}`);
  process.exit(1);
}
