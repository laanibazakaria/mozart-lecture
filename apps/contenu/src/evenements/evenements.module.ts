import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { Partitioners } from 'kafkajs';
import type { Configuration } from '../config.js';
import { CLIENT_KAFKA, PublicationService } from './publication.service.js';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: CLIENT_KAFKA,
        inject: [ConfigService],
        useFactory: (config: ConfigService<Configuration, true>) => ({
          transport: Transport.KAFKA,
          options: {
            client: {
              clientId: 'contenu',
              brokers: config.get('KAFKA_BROKERS', { infer: true }),
              // Essais de KafkaJS laissés par défaut : les limiter désactive les garanties
              // du producteur idempotent. L'import n'attend pas plus de 5 s pour autant
              // (PublicationService).
              connectionTimeout: 3000,
            },
            postfixId: '',
            // contenu ne consomme rien : pas de consommateur ni de groupe.
            producerOnlyMode: true,
            producer: {
              allowAutoTopicCreation: false,
              idempotent: true,
              maxInFlightRequests: 1,
              createPartitioner: Partitioners.DefaultPartitioner,
            },
          },
        }),
      },
    ]),
  ],
  providers: [PublicationService],
  exports: [PublicationService],
})
export class EvenementsModule {}
