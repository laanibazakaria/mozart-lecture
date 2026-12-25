import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { Partitioners } from 'kafkajs';
import type { Configuration } from '../config.js';
import { TraitementModule } from '../traitement/traitement.module.js';
import { DemandesConsommateur } from './demandes.consommateur.js';
import {
  CLIENT_KAFKA,
  DELAI_ENVOI,
  DELAI_ENVOI_MS,
  PublicationStatuts,
} from './publication-statuts.js';

@Module({
  imports: [
    TraitementModule,
    ClientsModule.registerAsync([
      {
        name: CLIENT_KAFKA,
        inject: [ConfigService],
        useFactory: (config: ConfigService<Configuration, true>) => ({
          transport: Transport.KAFKA,
          options: {
            client: {
              clientId: 'traitement',
              brokers: config.get('KAFKA_BROKERS', { infer: true }),
              // Essais de KafkaJS laissés par défaut : les limiter désactive les garanties
              // du producteur idempotent. Un envoi n'attend pas plus de 5 s pour autant.
              connectionTimeout: 3000,
            },
            postfixId: '',
            // Ce client ne fait que publier : le consommateur est celui de ServeurKafka.
            producerOnlyMode: true,
            producer: {
              allowAutoTopicCreation: false,
              idempotent: true,
              // Un seul envoi à la fois : les statuts gardent leur ordre.
              maxInFlightRequests: 1,
              createPartitioner: Partitioners.DefaultPartitioner,
            },
          },
        }),
      },
    ]),
  ],
  controllers: [DemandesConsommateur],
  providers: [
    PublicationStatuts,
    { provide: DELAI_ENVOI, useValue: DELAI_ENVOI_MS },
  ],
})
export class DemandesModule {}
