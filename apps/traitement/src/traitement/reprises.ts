import { PannePassagere } from './erreurs.js';

export type Attendre = (ms: number) => Promise<void>;

export const attendre: Attendre = (ms) =>
  new Promise((suite) => {
    setTimeout(suite, ms);
  });

const PREMIERE_ATTENTE_MS = 1000;

export interface OptionsReprises {
  /** Nouveaux essais, en plus du premier (TENTATIVES_MAX). */
  reprises: number;
  attendre: Attendre;
  /** Appelé avant chaque attente : pour le journal. */
  surReprise: (
    panne: PannePassagere,
    attenteMs: number,
    reprise: number,
  ) => void;
}

/**
 * Un essai, puis « reprises » autres après 1, 2, 4 s... pour une panne passagère seulement.
 * Toute autre erreur remonte aussitôt ; la dernière panne remonte aussi.
 */
export async function avecReprises<T>(
  action: () => Promise<T>,
  { reprises, attendre, surReprise }: OptionsReprises,
): Promise<T> {
  for (let reprise = 1; ; reprise += 1) {
    try {
      return await action();
    } catch (erreur) {
      if (!(erreur instanceof PannePassagere) || reprise > reprises) {
        throw erreur;
      }
      const attente = PREMIERE_ATTENTE_MS * 2 ** (reprise - 1);
      surReprise(erreur, attente, reprise);
      await attendre(attente);
    }
  }
}
