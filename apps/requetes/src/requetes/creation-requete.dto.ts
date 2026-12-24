import { IsIn, IsInt, Matches, Max, Min } from 'class-validator';
import { TYPES_REQUETE, type TypeRequete } from '../contrats/requete.js';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const CHAPITRE = {
  message: '« chapitre » : entier supérieur ou égal à 1 attendu.',
};

/** Corps de POST /api/v1/requetes. Le livre n'est pas vérifié (docs/contrats/api.md). */
export class CreationRequeteDto {
  @Matches(UUID, { message: '« livreId » : UUID attendu.' })
  livreId: string;

  // Plus grande valeur du type integer de PostgreSQL.
  @Max(2_147_483_647, CHAPITRE)
  @Min(1, CHAPITRE)
  @IsInt(CHAPITRE)
  chapitre: number;

  @IsIn(TYPES_REQUETE, { message: '« type » : RESUME ou AUDIO attendu.' })
  type: TypeRequete;
}
