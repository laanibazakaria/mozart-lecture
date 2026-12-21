import Link from "next/link";
import { classeLienSortie, Etat } from "@/components/etat";

// Chapitre introuvable, en vrai 404 : numéro mal formé (« abc », « 0 », « 01 ») ou absent
// de la table, livre inconnu ou pas encore disponible.
export default function ChapitreIntrouvable() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 sm:pt-16 lg:px-8">
      <Etat niveau="h1" className="mt-0" titre="Ce chapitre est introuvable">
        <p className="mt-3 text-muted-foreground">
          L’adresse est peut-être incomplète, ou ce livre n’a pas de chapitre à ce numéro.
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
