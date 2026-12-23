import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import type { Configuration } from '../config.js';
import { IdentiteService } from '../identite/identite.service.js';
import { RelaisController } from './relais.controller.js';
import { RelaisService } from './relais.service.js';

@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      // Un seul compteur par adresse IP, car le relais n'a qu'une méthode pour toutes ses
      // routes. L'adresse est celle de la connexion : X-Forwarded-For n'est pas cru.
      useFactory: (config: ConfigService<Configuration, true>) => [
        {
          ttl: 60_000,
          limit: config.get('LIMITE_REQUETES_PAR_MINUTE', { infer: true }),
          // Pas de punition : une place se libère dès qu'une demande a plus d'une minute.
          blockDuration: 0,
        },
      ],
    }),
  ],
  controllers: [RelaisController],
  providers: [RelaisService, IdentiteService],
})
export class RelaisModule {}
