import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { EtatKafka } from './etat-kafka.js';

@Module({
  imports: [TerminusModule],
  providers: [EtatKafka],
  exports: [EtatKafka],
})
export class EtatKafkaModule {}
