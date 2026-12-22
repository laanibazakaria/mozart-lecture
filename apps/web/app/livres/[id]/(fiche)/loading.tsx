// Chargement de la fiche (F6). Sous app/livres/[id]/layout.tsx, qui a déjà jugé le livre : un
// livre introuvable répond 404 avant ce squelette. Même conteneur et même lien de retour.
import { classeConteneurFiche, RetourCatalogue, SqueletteFiche } from "@/components/livre/fiche-livre";

export default function ChargementFiche() {
  return (
    <div className={classeConteneurFiche}>
      <RetourCatalogue />
      <div className="mt-4 sm:mt-8">
        <SqueletteFiche />
      </div>
    </div>
  );
}
