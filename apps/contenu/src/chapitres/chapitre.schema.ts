import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

/** Document de la collection chapitres : un chapitre d'un livre importé. */
@Schema({ collection: 'chapitres', versionKey: false })
export class ChapitreDocument {
  @Prop({ type: String, required: true })
  livreId: string;

  @Prop({ type: Number, required: true })
  numero: number;

  @Prop({ type: String, required: true })
  titre: string;

  @Prop({ type: String, default: '' })
  texte: string;

  @Prop({ type: Number, required: true })
  nbMots: number;

  @Prop({ type: Date, required: true })
  importeLe: Date;
}

export const SchemaChapitre = SchemaFactory.createForClass(ChapitreDocument);
SchemaChapitre.index({ livreId: 1, numero: 1 }, { unique: true });
