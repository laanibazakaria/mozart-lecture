import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { Partitioners } from 'kafkajs';
import type { Configuration } from '../config.js';
import { RequetesModule } from '../requetes/requetes.module.js';
import { CLIENT_KAFKA, RelaisOutbox } from './relais-outbox.service.js';

@Module({
  imports: [
    RequetesModule,
    ClientsModule.registerAsync([
      {
        name: CLIENT_KAFKA,
        inject: [ConfigService],
        useFactory: (config: ConfigService<Configuration, true>) => ({
          transport: Transport.KAFKA,
          options: {
            client: {
              clientId: 'requetes',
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
              // Un seul envoi à la fois : les messages gardent leur ordre.
              maxInFlightRequests: 1,
              createPartitioner: Partitioners.DefaultPartitioner,
            },
          },
        }),
      },
    ]),
  ],
  providers: [RelaisOutbox],
})
export class OutboxModule {}
