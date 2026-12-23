import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UtilisateursModule } from '../utilisateurs/utilisateurs.module.js';
import { CleJwt } from './cle-jwt.entity.js';
import { ClesService } from './cles.service.js';
import { JetonsController } from './jetons.controller.js';
import { JetonsService } from './jetons.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([CleJwt]), UtilisateursModule],
  controllers: [JetonsController],
  providers: [ClesService, JetonsService],
})
export class JetonsModule {}
