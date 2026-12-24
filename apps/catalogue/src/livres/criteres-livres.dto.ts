import { Transform } from 'class-transformer';
import { IsInt, IsOptional, Matches, Max, Min } from 'class-validator';
import { normaliserTexte } from '../commun/normaliser.js';

const PAGE = { message: '« page » : entier de 1 à 100 000 attendu.' };
const TAILLE = { message: '« taille » : entier de 1 à 100 attendu.' };

/** « 12 » devient 12. Le reste (texte, paramètre répété) est laissé à la validation. */
const EnEntier = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && /^\d{1,9}$/.test(value)
      ? Number(value)
      : value,
  );

/** Un critère vide ne filtre rien. */
const Critere = () =>
  Transform(({ value }: { value: unknown }) => {
    const texte = normaliserTexte(value);
    return texte === '' ? undefined : texte;
  });

/** Paramètres de GET /api/v1/livres. */
export class CriteresLivresDto {
  @Matches(/^\P{Cc}{1,200}$/u, {
    message: '« q » : un seul texte de 200 caractères au plus attendu.',
  })
  @Critere()
  @IsOptional()
  q?: string;

  @Matches(/^[a-z]{2}$/, {
    message:
      '« langue » : code de deux lettres minuscules attendu (fr, en...).',
  })
  @Critere()
  @IsOptional()
  langue?: string;

  @Max(100_000, PAGE)
  @Min(1, PAGE)
  @IsInt(PAGE)
  @EnEntier()
  page: number = 1;

  @Max(100, TAILLE)
  @Min(1, TAILLE)
  @IsInt(TAILLE)
  @EnEntier()
  taille: number = 20;
}
