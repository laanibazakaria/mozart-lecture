import { Type } from 'class-transformer';
import { IsIn, IsInt, IsString, IsUUID, Min, MinLength } from 'class-validator';

/** Champs communs aux deux routes POST /internal/resultats… */
class ResultatDto {
  @IsUUID('all', { message: '« requeteId » : UUID attendu.' })
  requeteId: string;

  @IsUUID('all', { message: '« livreId » : UUID attendu.' })
  livreId: string;

  // Envoyé en texte dans un formulaire multipart, en nombre dans du JSON.
  @Type(() => Number)
  @IsInt({ message: '« chapitre » : entier >= 1 attendu.' })
  @Min(1, { message: '« chapitre » : entier >= 1 attendu.' })
  chapitre: number;
}

/** POST /internal/resultats : un résumé, en JSON. */
export class ResumeDto extends ResultatDto {
  @IsIn(['RESUME'], {
    message: '« type » : « RESUME » attendu sur cette route.',
  })
  type: 'RESUME';

  @IsString({ message: '« texte » : chaîne attendue.' })
  @MinLength(1, { message: '« texte » : le résumé est vide.' })
  texte: string;
}

/** POST /internal/resultats/audio : les champs du formulaire, à côté du fichier WAV. */
export class AudioDto extends ResultatDto {
  @IsIn(['AUDIO'], { message: '« type » : « AUDIO » attendu sur cette route.' })
  type: 'AUDIO';
}
