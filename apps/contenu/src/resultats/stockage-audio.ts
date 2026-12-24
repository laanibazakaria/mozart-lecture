import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { GridFSBucket, ObjectId } from 'mongodb';
import type { Connection } from 'mongoose';

export interface MetadonneesAudio {
  requeteId: string;
  livreId: string;
  chapitre: number;
}

export const TYPE_AUDIO = 'audio/wav';

/** Fichiers WAV du seau GridFS audios. Les tests le remplacent par un double en mémoire. */
@Injectable()
export class StockageAudio {
  private seau: GridFSBucket | undefined;
  /** Les tests d'intégration le remplacent, pour travailler dans un seau à part. */
  protected readonly nomSeau: string = 'audios';

  constructor(@InjectConnection() private readonly connexion: Connection) {}

  private get audios(): GridFSBucket {
    if (!this.seau) {
      // Ouverte avant la création des fournisseurs, la connexion a déjà sa base.
      const base = this.connexion.db;
      if (!base) throw new Error('connexion MongoDB sans base');
      this.seau = new GridFSBucket(base, { bucketName: this.nomSeau });
    }
    return this.seau;
  }

  /** Enregistre le fichier ; renvoie son identifiant (24 caractères hexadécimaux). */
  async enregistrer(octets: Buffer, meta: MetadonneesAudio): Promise<string> {
    const envoi = this.audios.openUploadStream(`${meta.requeteId}.wav`, {
      metadata: { ...meta, contentType: TYPE_AUDIO },
    });
    await pipeline(Readable.from([octets]), envoi);
    return envoi.id.toHexString();
  }

  /** Taille du fichier en octets ; null s'il n'existe pas. */
  async taille(id: string): Promise<number | null> {
    const fichier = await this.audios
      .find({ _id: new ObjectId(id) }, { limit: 1 })
      .next();
    return fichier ? fichier.length : null;
  }

  /** Flux des octets debut à fin, bornes incluses comme dans HTTP. */
  ouvrir(id: string, debut: number, fin: number): Readable {
    // Dans GridFS, end exclut sa borne.
    return this.audios.openDownloadStream(new ObjectId(id), {
      start: debut,
      end: fin + 1,
    });
  }

  async supprimer(id: string): Promise<void> {
    await this.audios.delete(new ObjectId(id));
  }
}
