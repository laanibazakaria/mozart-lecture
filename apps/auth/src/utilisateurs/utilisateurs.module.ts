import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompteEnseignant } from './compte-enseignant.js';
import { Utilisateur } from './utilisateur.entity.js';
import { UtilisateursController } from './utilisateurs.controller.js';
import { UtilisateursService } from './utilisateurs.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Utilisateur])],
  controllers: [UtilisateursController],
  providers: [UtilisateursService, CompteEnseignant],
  exports: [UtilisateursService],
})
export class UtilisateursModule {}
