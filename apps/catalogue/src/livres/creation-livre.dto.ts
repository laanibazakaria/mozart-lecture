import { IsInt, IsOptional, Matches, Max, Min } from 'class-validator';
import { Normaliser } from '../commun/normaliser.js';

// Une expression « u » compte les caractères comme char_length de PostgreSQL. Un caractère
// de contrôle est refusé : la base n'accepte pas le caractère nul.
const TEXTE_COURT = /^\P{Cc}{1,200}$/u;
const TEXTE_LONG = /^[\P{Cc}\t\n\r]{1,2000}$/u;

const ANNEE = { message: '« annee » : entier de -3000 à 2100 attendu.' };

/** Corps de POST /api/v1/livres. Mêmes limites que les contraintes de la table. */
export class CreationLivreDto {
  @Matches(TEXTE_COURT, {
    message: '« titre » : de 1 à 200 caractères attendus.',
  })
  @Normaliser()
  titre: string;

  @Matches(TEXTE_COURT, {
    message: '« auteur » : de 1 à 200 caractères attendus.',
  })
  @Normaliser()
  auteur: string;

  @Max(2100, ANNEE)
  @Min(-3000, ANNEE)
  @IsInt(ANNEE)
  @IsOptional()
  annee?: number | null;

  @Matches(/^[a-z]{2}$/, {
    message:
      '« langue » : code de deux lettres minuscules attendu (fr, en...).',
  })
  langue: string;

  @Matches(TEXTE_LONG, {
    message: '« resume » : de 1 à 2 000 caractères attendus.',
  })
  @Normaliser()
  @IsOptional()
  resume?: string | null;
}
