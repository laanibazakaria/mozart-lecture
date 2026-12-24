import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configurerApplication } from './application.js';
import { JournalJson } from './commun/journal-json.js';
import type { Configuration } from './config.js';

// Configuration invalide ou base injoignable : NestJS journalise la cause, puis arrête
// le processus avec un code d'erreur.
const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  logger: new JournalJson(),
});
configurerApplication(app);
app.enableShutdownHooks();

const config = app.get<ConfigService<Configuration, true>>(ConfigService);
const port = config.get('PORT', { infer: true });
await app.listen(port);
new Logger('Demarrage').log(`catalogue écoute sur le port ${port}`);
