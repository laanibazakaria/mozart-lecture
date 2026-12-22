// Chargement du catalogue (F6) : le titre, la ligne des critères et la grille, à leur forme.
// Une nouvelle recherche, elle, garde la page et ne remontre que la grille (Suspense à clé).
import { classeConteneurCatalogue, EnTeteCatalogue } from "@/components/catalogue/en-tete-catalogue";
import { SqueletteCatalogue, SqueletteCriteres } from "@/components/catalogue/squelette";

export default function ChargementCatalogue() {
  return (
    <div className={classeConteneurCatalogue}>
      <EnTeteCatalogue criteres={<SqueletteCriteres />} />
      <SqueletteCatalogue />
    </div>
  );
}
