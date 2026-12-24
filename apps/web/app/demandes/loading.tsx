// Chargement de /demandes : le titre de la page et trois entrées du registre, à leur forme.
// Un rafraîchissement du suivi (router.refresh) ne le montre pas : la liste reste en place.
import { SqueletteRegistre } from "@/components/demandes/etats";

export default function ChargementDemandes() {
  return (
    <div className="page-demandes">
      <header className="max-w-2xl">
        <h1 className="text-[1.75rem] leading-tight tracking-[-0.015em] sm:text-[2rem]">Mes demandes</h1>
        <p className="mt-2 text-muted-foreground">
          Résumés et versions audio de vos chapitres, du plus récent au plus ancien.
        </p>
      </header>
      <SqueletteRegistre />
    </div>
  );
}
