import { Transform } from 'class-transformer';

/**
 * Retire les espaces de début et de fin, et écrit chaque lettre accentuée d'une seule façon
 * (Unicode NFC) : sans cela, deux « é » d'apparence identique pourraient ne pas se trouver.
 * Une valeur qui n'est pas un texte reste telle quelle : la validation la refuse ensuite.
 */
export const normaliserTexte = (valeur: unknown): unknown =>
  typeof valeur === 'string' ? valeur.normalize('NFC').trim() : valeur;

export const Normaliser = () =>
  Transform(({ value }: { value: unknown }) => normaliserTexte(value));
