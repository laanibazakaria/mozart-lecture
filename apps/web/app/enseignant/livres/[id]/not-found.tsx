import Link from "next/link";
import { classeLienSortie, Etat } from "@/components/etat";

// Livre introuvable dans l'espace enseignant : identifiant inconnu ou mal formé.
export default function LivreEnseignantIntrouvable() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 sm:pt-16 lg:px-8">
      <Etat niveau="h1" className="mt-0" titre="Ce livre est introuvable">
        <p className="mt-3 text-muted-foreground">
          L’adresse est peut-être incomplète. Aucune fiche ne porte cet identifiant.
        </p>
        <div className="mt-5">
          <Link href="/enseignant/livres" className={classeLienSortie}>
            Ajouter un livre
          </Link>
        </div>
      </Etat>
    </div>
  );
}
