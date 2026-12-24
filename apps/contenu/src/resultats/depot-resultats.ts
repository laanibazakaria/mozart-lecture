import { Injectable, type OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { mongo, Types, type Model } from 'mongoose';
import type {
  Resultat,
  ResultatEnregistre,
  TypeRequete,
} from '../contrats/contenu.js';
import { ResultatDocument } from './resultat.schema.js';

export interface NouveauResultat {
  requeteId: string;
  livreId: string;
  chapitre: number;
  type: TypeRequete;
  texte?: string;
  mediaId?: string;
}

const DOUBLON = 11000;

/** Accès à la collection resultats. Les tests le remplacent par un double en mémoire. */
@Injectable()
export class DepotResultats implements OnModuleInit {
  constructor(
    @InjectModel(ResultatDocument.name)
    private readonly modele: Model<ResultatDocument>,
  ) {}

  /** Attend l'index unique sur requeteId avant de servir. */
  async onModuleInit(): Promise<void> {
    await this.modele.init();
  }

  /** id : 24 caractères hexadécimaux, vérifiés par l'appelant. */
  async trouverParId(id: string): Promise<Resultat | null> {
    const doc = await this.modele.findById(id).lean();
    if (!doc) return null;
    return {
      id: doc._id.toHexString(),
      requeteId: doc.requeteId,
      livreId: doc.livreId,
      chapitre: doc.chapitre,
      type: doc.type,
      ...(doc.texte === undefined ? {} : { texte: doc.texte }),
      ...(doc.mediaId ? { mediaId: doc.mediaId.toHexString() } : {}),
      creeLe: doc.creeLe.toISOString(),
    };
  }

  async trouverParRequete(
    requeteId: string,
  ): Promise<ResultatEnregistre | null> {
    const doc = await this.modele
      .findOne({ requeteId }, { _id: 1, mediaId: 1 })
      .lean();
    return doc ? enregistre(doc._id, doc.mediaId) : null;
  }

  /** Insère le résultat ; null si la demande en a déjà un (index unique). */
  async inserer(champs: NouveauResultat): Promise<ResultatEnregistre | null> {
    const { mediaId, ...reste } = champs;
    try {
      const doc = await this.modele.create({
        ...reste,
        ...(mediaId ? { mediaId: new Types.ObjectId(mediaId) } : {}),
        creeLe: new Date(),
      });
      return enregistre(doc._id, doc.mediaId);
    } catch (erreur) {
      if (erreur instanceof mongo.MongoServerError && erreur.code === DOUBLON) {
        return null;
      }
      throw erreur;
    }
  }
}

function enregistre(
  id: Types.ObjectId,
  mediaId: Types.ObjectId | undefined,
): ResultatEnregistre {
  return {
    resultatId: id.toHexString(),
    ...(mediaId ? { mediaId: mediaId.toHexString() } : {}),
  };
}
