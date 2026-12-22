import Link from "next/link";
import { classeLienSortie, Etat } from "@/components/etat";

// Livre introuvable : identifiant inconnu ou mal formé, ou livre pas encore disponible ; pas
// d'un chapitre (le lecteur aura sa propre page « introuvable », au lot 2).
export default function LivreIntrouvable() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 sm:pt-16 lg:px-8">
      <Etat niveau="h1" className="mt-0" titre="Ce livre est introuvable">
        <p className="mt-3 text-muted-foreground">
          L’adresse est peut-être incomplète, ou ce livre n’est pas encore disponible.
        </p>
        <div className="mt-5">
          <Link href="/" className={classeLienSortie}>
            Revenir au catalogue
          </Link>
        </div>
      </Etat>
    </div>
  );
}
