import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository, SelectQueryBuilder } from 'typeorm';
import type { ContenuImporte } from '../contrats/contenu-importe.js';
import type { LivrePublic, Page } from '../contrats/livre.js';
import type { CreationLivreDto } from './creation-livre.dto.js';
import type { CriteresLivresDto } from './criteres-livres.dto.js';
import { Livre } from './livre.entity.js';

export type IssueImport = 'applique' | 'deja-traite' | 'inconnu';

@Injectable()
export class LivresService {
  constructor(
    @InjectRepository(Livre) private readonly livres: Repository<Livre>,
  ) {}

  /** Crée la fiche en brouillon ; le statut, les nombres et les dates viennent de la base. */
  async creer(fiche: CreationLivreDto): Promise<LivrePublic> {
    const { titre, auteur, annee = null, langue, resume = null } = fiche;
    return versPublic(
      await this.livres.save(
        this.livres.create({ titre, auteur, annee, langue, resume }),
      ),
    );
  }

  /** Un livre, quel que soit son statut. */
  async trouver(id: string): Promise<LivrePublic | null> {
    const livre = await this.livres.findOneBy({ id });
    return livre && versPublic(livre);
  }

  /** Une page des livres disponibles, triés par titre. */
  async lister(criteres: CriteresLivresDto): Promise<Page<LivrePublic>> {
    const [livres, total] = await requeteListe(
      this.livres,
      criteres,
    ).getManyAndCount();
    const { page, taille } = criteres;
    return { elements: livres.map(versPublic), total, page, taille };
  }

  /**
   * Rend le livre disponible, avec ses nombres. La comparaison de l'événement et la mise à
   * jour tiennent dans une seule instruction : un message reçu deux fois ne change rien.
   */
  async appliquerImport(evenement: ContenuImporte): Promise<IssueImport> {
    const { id, livreId, nbChapitres, nbMots } = evenement;
    const { affected } = await this.livres
      .createQueryBuilder()
      .update()
      .set({
        nbChapitres,
        nbMots,
        statut: 'disponible',
        dernierEvenementId: id,
        // Avance toujours d'au moins 1 ms, la précision des dates de l'API.
        majLe: () => "greatest(now(), maj_le + interval '1 millisecond')",
      })
      .where('id = :livreId', { livreId })
      .andWhere('dernier_evenement_id IS DISTINCT FROM :id', { id })
      .execute();
    if (affected) return 'applique';
    return (await this.livres.existsBy({ id: livreId }))
      ? 'deja-traite'
      : 'inconnu';
  }
}

export function requeteListe(
  livres: Repository<Livre>,
  { q, langue, page, taille }: CriteresLivresDto,
): SelectQueryBuilder<Livre> {
  const requete = livres
    .createQueryBuilder('livre')
    .where("livre.statut = 'disponible'")
    .orderBy('livre.titre')
    // Deux livres de même titre gardent ainsi leur place d'une page à l'autre.
    .addOrderBy('livre.id')
    .offset((page - 1) * taille)
    .limit(taille);
  if (langue !== undefined) {
    requete.andWhere('livre.langue = :langue', { langue });
  }
  if (q !== undefined) {
    // Même expression que l'index ix_livres_recherche : sinon, PostgreSQL ne l'emploie pas.
    // Les deux côtés passent par la même fonction lower, avec les mêmes règles.
    requete.andWhere(
      `lower(livre.titre || ' ' || livre.auteur) LIKE lower(CAST(:motif AS text) COLLATE "fr-x-icu")`,
      { motif: `%${echapper(q)}%` },
    );
  }
  return requete;
}

/** Dans un motif LIKE, « % », « _ » et « \ » ont un sens spécial : « \ » le leur retire. */
const echapper = (texte: string): string => texte.replace(/[%_\\]/g, '\\$&');

/** Ne garde que les champs du contrat : dernierEvenementId ne sort jamais du service. */
function versPublic(livre: Livre): LivrePublic {
  const { id, titre, auteur, annee, langue, resume } = livre;
  const { statut, nbChapitres, nbMots, creeLe, majLe } = livre;
  return {
    id,
    titre,
    auteur,
    annee,
    langue,
    resume,
    statut,
    nbChapitres,
    nbMots,
    creeLe,
    majLe,
  };
}
