import { Module } from '@nestjs/common';
import { IdentiteService } from '../identite/identite.service.js';
import { RelaisController } from './relais.controller.js';
import { RelaisService } from './relais.service.js';

@Module({
  controllers: [RelaisController],
  providers: [RelaisService, IdentiteService],
})
export class RelaisModule {}
