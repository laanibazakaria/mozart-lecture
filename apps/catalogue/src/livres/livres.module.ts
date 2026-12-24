import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Livre } from './livre.entity.js';
import { LivresConsommateur } from './livres.consommateur.js';
import { LivresController } from './livres.controller.js';
import { LivresService } from './livres.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Livre])],
  controllers: [LivresController, LivresConsommateur],
  providers: [LivresService],
})
export class LivresModule {}
