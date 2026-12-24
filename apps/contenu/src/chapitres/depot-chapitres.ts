import { Injectable, type OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { ChapitreTexte } from '../contrats/contenu.js';
import { ChapitreDocument } from './chapitre.schema.js';
import type { ChapitreDecoupe } from './decoupage.js';

/** Accès à la collection chapitres. Les tests le remplacent par un double en mémoire. */
@Injectable()
export class DepotChapitres implements OnModuleInit {
  constructor(
    @InjectModel(ChapitreDocument.name)
    private readonly modele: Model<ChapitreDocument>,
  ) {}

  /** Attend l'index unique { livreId, numero } avant de servir. */
  async onModuleInit(): Promise<void> {
    await this.modele.init();
  }

  /**
   * Remplace les chapitres d'un livre. MongoDB tourne sans jeu de réplicas, donc sans
   * transaction : chaque chapitre est remplacé à sa place, puis les numéros en trop
   * sont supprimés. Un lecteur voit à tout moment, chapitre par chapitre, l'ancien ou le
   * nouveau texte, jamais un livre vide.
   */
  async remplacer(
    livreId: string,
    chapitres: ChapitreDecoupe[],
  ): Promise<void> {
    const importeLe = new Date();
    await this.modele.bulkWrite(
      chapitres.map((c) => ({
        replaceOne: {
          filter: { livreId, numero: c.numero },
          replacement: { livreId, ...c, importeLe },
          upsert: true,
        },
      })),
      { ordered: true },
    );
    await this.modele.deleteMany({
      livreId,
      numero: { $gt: chapitres.length },
    });
  }

  /** Chapitres d'un livre, sans leur texte, dans l'ordre ; [] si le livre est inconnu. */
  async lister(livreId: string): Promise<Omit<ChapitreDecoupe, 'texte'>[]> {
    return this.modele
      .find({ livreId }, { _id: 0, numero: 1, titre: 1, nbMots: 1 })
      .sort({ numero: 1 })
      .lean();
  }

  async trouver(
    livreId: string,
    numero: number,
  ): Promise<ChapitreTexte | null> {
    const chapitre = await this.modele
      .findOne({ livreId, numero }, { _id: 0, importeLe: 0 })
      .lean();
    if (!chapitre) return null;
    const { titre, texte, nbMots } = chapitre;
    return { numero, titre, nbMots, livreId, texte };
  }
}
