import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Probleme } from '../commun/probleme.js';
import type { Configuration } from '../config.js';
import { UtilisateursService } from './utilisateurs.service.js';

/**
 * Crée le compte enseignant au démarrage, après les migrations et avant l'écoute du port.
 * Un compte existant n'est jamais modifié : ni son mot de passe, ni son rôle.
 */
@Injectable()
export class CompteEnseignant implements OnApplicationBootstrap {
  private readonly journal = new Logger(CompteEnseignant.name);

  constructor(
    private readonly utilisateurs: UtilisateursService,
    private readonly config: ConfigService<Configuration, true>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const email = this.config.get('ENSEIGNANT_EMAIL', { infer: true });
    const motDePasse = this.config.get('ENSEIGNANT_MOT_DE_PASSE', {
      infer: true,
    });

    if (!(await this.utilisateurs.trouverParEmail(email))) {
      try {
        await this.utilisateurs.creer({
          email,
          motDePasse,
          nom: 'Enseignant MOZART',
          role: 'enseignant',
        });
        this.journal.log('Compte enseignant créé.');
        return;
      } catch (erreur) {
        // 409 : une autre instance vient de créer le compte. Il existe, c'est le but.
        if (!(erreur instanceof Probleme && erreur.getStatus() === 409)) {
          throw erreur;
        }
      }
    }

    const compte = await this.utilisateurs.trouverParEmail(email);
    if (compte?.role === 'enseignant') {
      this.journal.log('Compte enseignant déjà présent, inchangé.');
    } else {
      this.journal.warn(
        "ENSEIGNANT_EMAIL désigne un compte étudiant : aucun compte enseignant n'est créé.",
      );
    }
  }
}
