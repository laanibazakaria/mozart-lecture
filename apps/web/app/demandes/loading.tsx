// Chargement de /demandes : le titre de la page et trois entrées du registre, à leur forme.
// Un rafraîchissement du suivi (router.refresh) ne le montre pas : la liste reste en place.
import { SqueletteRegistre } from "@/components/demandes/etats";

export default function ChargementDemandes() {
  return (
    <div className="page-demandes">
      <header className="max-w-2xl">
        <h1 className="text-[2rem] leading-tight sm:text-5xl">Mes demandes</h1>
        <p className="mt-3 text-muted-foreground sm:text-lg">
          Résumés et versions audio de vos chapitres, du plus récent au plus ancien.
        </p>
      </header>
      <SqueletteRegistre />
    </div>
  );
}
