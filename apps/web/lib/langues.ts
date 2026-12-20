// Langues des livres. Le contrat accepte tout code ISO 639-1 (« fr », « en »…) : le filtre
// propose une liste réglable, et tout autre code valide reste accepté et nommé.
// Module pur, testé par node --test.

/** Langues proposées par le filtre du catalogue, dans cet ordre. */
export const LANGUES_PROPOSEES: readonly string[] = ["fr", "en"];

const CODE_LANGUE = /^[a-z]{2}$/;

const noms = new Intl.DisplayNames(["fr"], { type: "language", fallback: "none" });

export function estCodeLangue(valeur: string | null | undefined): valeur is string {
  return typeof valeur === "string" && CODE_LANGUE.test(valeur);
}

/** Nom français de la langue, en minuscules (« français », « anglais »), ou le code en capitales. */
export function nomLangue(code: string): string {
  return (estCodeLangue(code) ? noms.of(code) : undefined) ?? code.toUpperCase();
}

/** Nom pour un libellé autonome : « Français », « Anglais ». */
export function libelleLangue(code: string): string {
  const nom = nomLangue(code);
  return nom.charAt(0).toLocaleUpperCase("fr") + nom.slice(1);
}

/** Langues du filtre : la liste proposée, plus la langue demandée si elle n'y est pas. */
export function languesDuFiltre(courante: string | null): string[] {
  const langues = [...LANGUES_PROPOSEES];
  if (estCodeLangue(courante) && !langues.includes(courante)) langues.push(courante);
  return langues;
}
