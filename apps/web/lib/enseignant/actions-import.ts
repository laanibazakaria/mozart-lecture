"use server";

// Server Action de l'import du texte d'un livre (F5). Le fichier est vérifié de nouveau ici
// (type et taille), avant tout appel : la vérification du navigateur peut être contournée.
// Il part en multipart/form-data, dans le champ « fichier » (PUT /api/v1/livres/{id}/contenu).
// La réponse n'est pas datée ici : le navigateur mesure lui-même le temps du suivi.
import { importerContenu } from "@/lib/api/client";
import { estErreurApi } from "@/lib/api/erreur-api";
import { erreurDImport, lireImport, type EtatImport } from "@/lib/enseignant/formulaire-import";

export async function importerTexte(etat: EtatImport, donnees: FormData): Promise<EtatImport> {
  const base = { envoi: etat.envoi + 1, importe: null };
  const lu = lireImport(donnees);
  if (!lu.ok) return { ...base, erreurFichier: lu.erreurFichier, erreur: lu.erreur };

  try {
    const recu = await importerContenu(lu.livreId, lu.fichier, lu.fichier.name);
    return {
      ...base,
      erreurFichier: null,
      erreur: null,
      importe: {
        nbChapitres: recu.nbChapitres,
        nbMots: recu.nbMots,
        statutAvant: lu.statutAvant,
        majLeAvant: lu.majLeAvant,
      },
    };
  } catch (erreur) {
    if (!estErreurApi(erreur)) throw erreur;
    return { ...base, ...erreurDImport(erreur) };
  }
}
