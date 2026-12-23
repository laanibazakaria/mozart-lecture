import { IsString, Length, Matches, MaxLength } from 'class-validator';
import { ADRESSE, LONGUEUR_MAX_ADRESSE } from '../commun/adresse.js';

const EMAIL = { message: '« email » : adresse électronique valide attendue.' };
const MOT_DE_PASSE = {
  message: '« motDePasse » : de 1 à 128 caractères attendus.',
};

/**
 * Corps de POST /api/v1/auth/connexion. Un mot de passe trop court pour l'inscription donne
 * un 401, comme tout mauvais mot de passe.
 */
export class ConnexionDto {
  @MaxLength(LONGUEUR_MAX_ADRESSE, EMAIL)
  @Matches(ADRESSE, EMAIL)
  @IsString(EMAIL)
  email: string;

  @Length(1, 128, MOT_DE_PASSE)
  @IsString(MOT_DE_PASSE)
  motDePasse: string;
}
