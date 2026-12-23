/** Adresse électronique : un « @ », un point dans le domaine, ni espace ni caractère de contrôle. */
export const ADRESSE = /^[^\s@\p{Cc}]+@[^\s@\p{Cc}]+\.[^\s@\p{Cc}]+$/u;
export const LONGUEUR_MAX_ADRESSE = 254;
