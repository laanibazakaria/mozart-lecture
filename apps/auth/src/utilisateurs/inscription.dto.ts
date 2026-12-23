import { Transform } from 'class-transformer';
import { IsString, Length, Matches, MaxLength } from 'class-validator';
import { ADRESSE, LONGUEUR_MAX_ADRESSE } from '../commun/adresse.js';

const EMAIL = {
  message: `« email » : adresse électronique valide attendue (${LONGUEUR_MAX_ADRESSE} caractères au plus).`,
};
const MOT_DE_PASSE = {
  message: '« motDePasse » : de 8 à 128 caractères attendus.',
};
const NOM = {
  message: '« nom » : de 1 à 100 caractères attendus.',
};

/** Corps de POST /api/v1/auth/inscription. Le rôle n'en fait pas partie : il donne un 400. */
export class InscriptionDto {
  @MaxLength(LONGUEUR_MAX_ADRESSE, EMAIL)
  @Matches(ADRESSE, EMAIL)
  @IsString(EMAIL)
  email: string;

  @Length(8, 128, MOT_DE_PASSE)
  @IsString(MOT_DE_PASSE)
  motDePasse: string;

  // PostgreSQL refuse le caractère nul dans un texte : aucun caractère de contrôle ici.
  @Matches(/^\P{Cc}*$/u, NOM)
  @Length(1, 100, NOM)
  @IsString(NOM)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  nom: string;
}
