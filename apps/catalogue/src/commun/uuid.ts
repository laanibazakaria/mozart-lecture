const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Toute autre valeur serait refusée par le type uuid de PostgreSQL, avec une erreur 500. */
export const estUuid = (valeur: unknown): valeur is string =>
  typeof valeur === 'string' && UUID.test(valeur);
