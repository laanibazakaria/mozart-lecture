import { RepereEnseignant } from "@/components/enseignant/repere";
import { typographier } from "@/lib/typographie";

// Le haut de « Ajouter un livre » (étape 1 sur 2), partagé par la page et son loading.tsx
// (F6) : le repère et le folio, le titre, la phrase qui annonce les deux étapes.
export function EnTeteAjout() {
  return (
    <>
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
    </>
  );
}
