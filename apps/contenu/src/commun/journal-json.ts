import { ConsoleLogger, Injectable } from '@nestjs/common';
import { idRequeteCourante } from './contexte-requete.js';

/** Journal JSON de NestJS, dont chaque ligne porte le x-request-id de la requête en cours. */
@Injectable()
export class JournalJson extends ConsoleLogger {
  constructor() {
    super({ json: true });
  }

  protected override getJsonLogObject(
    ...args: Parameters<ConsoleLogger['getJsonLogObject']>
  ): ReturnType<ConsoleLogger['getJsonLogObject']> {
    const ligne = super.getJsonLogObject(...args);
    const id = idRequeteCourante();
    return id === undefined ? ligne : { ...ligne, 'x-request-id': id };
  }
}
