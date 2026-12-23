import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configurerApplication, OPTIONS_APPLICATION } from './application.js';
import { JournalJson } from './commun/journal-json.js';
import type { Configuration } from './config.js';

// Configuration invalide : NestJS journalise la cause, puis arrête le processus avec un
// code d'erreur.
const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  ...OPTIONS_APPLICATION,
  logger: new JournalJson(),
});
configurerApplication(app);
app.enableShutdownHooks();

const config = app.get<ConfigService<Configuration, true>>(ConfigService);
const port = config.get('PORT', { infer: true });
await app.listen(port);
new Logger('Demarrage').log(`gateway écoute sur le port ${port}`);
