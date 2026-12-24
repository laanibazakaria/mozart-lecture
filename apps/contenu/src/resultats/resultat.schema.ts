import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { TypeRequete } from '../contrats/contenu.js';

/** Document de la collection resultats : le résumé ou l'audio d'une demande. */
@Schema({ collection: 'resultats', versionKey: false })
export class ResultatDocument {
  /** Index unique : c'est lui qui rend les routes internes idempotentes. */
  @Prop({ type: String, required: true, unique: true })
  requeteId: string;

  @Prop({ type: String, required: true })
  livreId: string;

  @Prop({ type: Number, required: true })
  chapitre: number;

  @Prop({ type: String, required: true, enum: ['RESUME', 'AUDIO'] })
  type: TypeRequete;

  @Prop({ type: String })
  texte?: string;

  /** Fichier du seau GridFS audios. */
  @Prop({ type: Types.ObjectId })
  mediaId?: Types.ObjectId;

  @Prop({ type: Date, required: true })
  creeLe: Date;
}

export const SchemaResultat = SchemaFactory.createForClass(ResultatDocument);
