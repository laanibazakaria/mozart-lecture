import { STATUTS_REQUETE, type StatutRequete } from '../contrats/requete.js';
import { faitAvancer, statutsPrecedents } from './transitions.js';

describe('transitions de statut', () => {
  it.each<[StatutRequete, StatutRequete]>([
    ['en_attente', 'en_cours'],
    ['en_attente', 'termine'],
    ['en_attente', 'echec'],
    ['en_cours', 'termine'],
    ['en_cours', 'echec'],
  ])('%s → %s fait avancer la demande', (actuel, recu) => {
    expect(faitAvancer(actuel, recu)).toBe(true);
  });

  it.each<[StatutRequete, StatutRequete]>([
    // Le même statut, relu : rien ne change.
    ['en_attente', 'en_attente'],
    ['en_cours', 'en_cours'],
    ['termine', 'termine'],
    ['echec', 'echec'],
    // Un statut plus ancien, arrivé en retard.
    ['en_cours', 'en_attente'],
    ['termine', 'en_cours'],
    ['echec', 'en_cours'],
    ['termine', 'en_attente'],
    // termine et echec sont finals.
    ['termine', 'echec'],
    ['echec', 'termine'],
  ])('%s → %s est ignoré', (actuel, recu) => {
    expect(faitAvancer(actuel, recu)).toBe(false);
  });

  it('donne les statuts que l’UPDATE conditionnel accepte', () => {
    expect(statutsPrecedents('en_cours')).toEqual(['en_attente']);
    expect(statutsPrecedents('termine')).toEqual(['en_attente', 'en_cours']);
    expect(statutsPrecedents('echec')).toEqual(['en_attente', 'en_cours']);
    expect(statutsPrecedents('en_attente')).toEqual([]);
  });

  it('suit la même règle que faitAvancer, pour chaque paire', () => {
    for (const recu of STATUTS_REQUETE) {
      for (const actuel of STATUTS_REQUETE) {
        expect(statutsPrecedents(recu).includes(actuel)).toBe(
          faitAvancer(actuel, recu),
        );
      }
    }
  });
});
