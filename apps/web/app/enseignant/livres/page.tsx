// Espace enseignant : /enseignant/livres, la création de la fiche d'un livre (F5, étape 1
// sur 2). Sans cookie, proxy.ts renvoie vers /connexion avant la page. Un étudiant voit
// l'état « Cet espace est réservé aux enseignants » ; la passerelle, seule juge, répondrait
// 403 à son envoi. Aucune liste des livres de l'enseignant : le contrat n'en prévoit pas.
// La fiche créée, la Server Action mène à /enseignant/livres/{id}.
import type { Metadata } from "next";
import { etatAccesEnseignant } from "@/components/enseignant/acces";
import { FormulaireLivre } from "@/components/enseignant/formulaire-livre";
import { RepereEnseignant } from "@/components/enseignant/repere";
import { ADRESSE_ESPACE_ENSEIGNANT } from "@/lib/enseignant/formulaire-livre";
import { typographier } from "@/lib/typographie";

export const metadata: Metadata = { title: "Ajouter un livre" };

export default async function PageAjouterLivre() {
  const refus = await etatAccesEnseignant(ADRESSE_ESPACE_ENSEIGNANT);
  if (refus) return refus;

  return (
    <div className="atelier-page">
      <div className="max-w-[36rem]">
        <RepereEnseignant retour={{ href: "/", libelle: "Catalogue" }} etape={1} />
        <header className="atelier-ouverture">
          <h1 id="titre-page" className="text-[2rem] leading-tight sm:text-5xl">
            Ajouter un livre
          </h1>
          <p className="mt-3 text-[1.0625rem] text-muted-foreground sm:mt-4 sm:text-lg">
            {typographier(
              "Créez la fiche, puis importez le texte. Le livre reste en brouillon, invisible dans le catalogue, jusqu’à l’import.",
            )}
          </p>
        </header>
        <div className="page-session-formulaire">
          <FormulaireLivre />
        </div>
      </div>
    </div>
  );
}
