// Espace enseignant : /enseignant/livres, la création de la fiche d'un livre (F5, étape 1
// sur 2). Sans cookie, proxy.ts renvoie vers /connexion avant la page. Un étudiant voit
// l'état « Cet espace est réservé aux enseignants », rendu par le layout au-dessus du
// loading.tsx (F6) : jamais le squelette du formulaire ; la passerelle, seule juge,
// répondrait 403 à son envoi. Aucune liste des livres de l'enseignant : le contrat n'en prévoit pas.
// La fiche créée, la Server Action mène à /enseignant/livres/{id}.
import type { Metadata } from "next";
import { titreRefusEnseignant } from "@/components/enseignant/acces";
import { EnTeteAjout } from "@/components/enseignant/en-tete-ajout";
import { FormulaireLivre } from "@/components/enseignant/formulaire-livre";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await titreRefusEnseignant()) ?? "Ajouter un livre" };
}

export default function PageAjouterLivre() {
  return (
    <div className="atelier-page">
      <div className="max-w-[36rem]">
        <EnTeteAjout />
        <div className="page-session-formulaire">
          <FormulaireLivre />
        </div>
      </div>
    </div>
  );
}
