// Chargement de « Ajouter un livre » (F6) : le repère, le titre et la phrase, réels, puis les
// champs à leur taille. Un étudiant verra ensuite l'état « réservé aux enseignants ».
import { EnTeteAjout } from "@/components/enseignant/en-tete-ajout";
import { SqueletteFormulaireLivre } from "@/components/enseignant/squelettes";

export default function ChargementAjout() {
  return (
    <div className="atelier-page">
      <div className="max-w-[36rem]">
        <EnTeteAjout />
        <div className="page-session-formulaire">
          <SqueletteFormulaireLivre />
        </div>
      </div>
    </div>
  );
}
