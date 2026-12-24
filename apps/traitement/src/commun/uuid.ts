const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Forme des identifiants du contrat, sauf resultatId et mediaId. */
export const estUuid = (valeur: unknown): valeur is string =>
  typeof valeur === 'string' && UUID.test(valeur);
