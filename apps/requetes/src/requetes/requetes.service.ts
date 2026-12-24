import { randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { idRequeteCourante } from '../commun/contexte-requete.js';
import { Probleme } from '../commun/probleme.js';
import { estUuid } from '../commun/uuid.js';
import type { StatutRecu } from '../contrats/requete-statut.js';
import type { CreationRequeteDto } from './creation-requete.dto.js';
import {
  CleDejaEmployee,
  DepotRequetes,
  type IssueStatut,
} from './depot-requetes.js';
import type { Requete } from './requete.entity.js';

/** Une demande, et si elle vient d'être créée (202) ou existait déjà pour cette clé (200). */
export interface Creation {
  requete: Requete;
  creee: boolean;
}

@Injectable()
export class RequetesService {
  private readonly journal = new Logger(RequetesService.name);

  constructor(private readonly depot: DepotRequetes) {}

  /**
   * Même clé, même utilisateur : la demande déjà enregistrée, sans en créer une autre. Deux
   * envois simultanés de la même clé se départagent par l'index unique : le second relit
   * la demande du premier.
   */
  async creer(
    utilisateurId: string,
    corps: CreationRequeteDto,
    cle: string | null,
  ): Promise<Creation> {
    if (cle !== null) {
      const existante = await this.depot.trouverParCle(utilisateurId, cle);
      if (existante) return { requete: existante, creee: false };
    }
    try {
      const requete = await this.depot.creer({
        utilisateurId,
        livreId: corps.livreId.toLowerCase(),
        chapitre: corps.chapitre,
        type: corps.type,
        cleIdempotence: cle,
        xRequestId: idRequeteCourante() ?? randomUUID(),
      });
      this.journal.log(
        `Demande ${requete.id} enregistrée : ${requete.type}, chapitre ${requete.chapitre} du livre ${requete.livreId}`,
      );
      return { requete, creee: true };
    } catch (erreur) {
      if (!(erreur instanceof CleDejaEmployee) || cle === null) throw erreur;
      const gagnante = await this.depot.trouverParCle(utilisateurId, cle);
      if (!gagnante) throw erreur;
      return { requete: gagnante, creee: false };
    }
  }

  lister(utilisateurId: string): Promise<Requete[]> {
    return this.depot.lister(utilisateurId);
  }

  async trouver(id: string, utilisateurId: string): Promise<Requete> {
    // Un identifiant mal formé ne désigne aucune demande ; le type uuid le refuserait.
    const requete = estUuid(id)
      ? await this.depot.trouver(id.toLowerCase(), utilisateurId)
      : null;
    if (!requete) throw new Probleme(404, `Aucune demande ${id}.`);
    return requete;
  }

  appliquerStatut(recu: StatutRecu): Promise<IssueStatut> {
    return this.depot.appliquerStatut(recu);
  }
}
