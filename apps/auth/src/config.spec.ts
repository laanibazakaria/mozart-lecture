import { lireConfiguration } from './config.js';

const MINIMUM = {
  PGPASSWORD: 'secret-de-la-base',
  ENSEIGNANT_EMAIL: 'enseignant@mozart.local',
  ENSEIGNANT_MOT_DE_PASSE: 'secret-enseignant',
};

describe('lireConfiguration', () => {
  it('complète les variables facultatives avec les valeurs locales du contrat', () => {
    expect(lireConfiguration(MINIMUM)).toEqual({
      ...MINIMUM,
      PORT: 3101,
      PGHOST: 'localhost',
      PGPORT: 5432,
      PGDATABASE: 'auth',
      PGUSER: 'auth',
      JWT_EMETTEUR: 'mozart-auth',
      JWT_AUDIENCE: 'mozart',
      JWT_DUREE_S: 3600,
    });
  });

  it('nomme toutes les variables obligatoires absentes ou vides', () => {
    expect(() => lireConfiguration({ PGPASSWORD: ' ' })).toThrow(
      /PGPASSWORD.*ENSEIGNANT_EMAIL.*ENSEIGNANT_MOT_DE_PASSE/,
    );
  });

  it.each([
    ['PORT', 'abc'],
    ['PORT', '70000'],
    ['PGPORT', '0'],
    ['JWT_DUREE_S', '1.5'],
    ['ENSEIGNANT_EMAIL', 'sans-arobase'],
    ['ENSEIGNANT_MOT_DE_PASSE', 'court'],
  ])('refuse %s invalide sans citer sa valeur', (nom, valeur) => {
    let message = '';
    try {
      lireConfiguration({ ...MINIMUM, [nom]: valeur });
    } catch (erreur) {
      message = (erreur as Error).message;
    }
    expect(message).toContain(nom);
    expect(message).not.toContain(`« ${valeur} »`);
    expect(message).not.toContain('secret-');
    if (nom.startsWith('ENSEIGNANT')) expect(message).not.toContain(valeur);
  });
});
