import Link from "next/link";
import { CouvertureLivre } from "@/components/couverture-livre";
import type { Livre } from "@/lib/api/types";
import { libelleLangue } from "@/lib/langues";
import { composerSelonLangue } from "@/lib/typographie";

type CarteLivreProps = {
  livre: Pick<Livre, "id" | "titre" | "auteur" | "annee" | "langue" | "nbChapitres">;
};

const chapitres = (n: number) => (n <= 1 ? `${n} chapitre` : `${n} chapitres`);

// Carte d'un livre du catalogue : couverture et titre forment le lien vers sa fiche ;
// l'auteur, l'année, la langue et le nombre de chapitres suivent, rien d'autre.
export function CarteLivre({ livre }: CarteLivreProps) {
  const { id, titre, auteur, annee, langue, nbChapitres } = livre;
  const metadonnees = [annee === null ? null : String(annee), libelleLangue(langue), chapitres(nbChapitres)]
    .filter((m): m is string => m !== null);

  return (
    <article className="group relative flex flex-col">
      <Link href={`/livres/${id}`} className="block rounded-sm">
        <CouvertureLivre
          titre={titre}
          auteur={auteur}
          langue={langue}
          className="transition-transform duration-200 ease-out group-hover:-translate-y-1"
        />
        <h2
          lang={langue}
          className="mt-4 text-lg leading-snug decoration-mise-en-avant decoration-2 underline-offset-4 group-hover:underline"
        >
          {composerSelonLangue(titre, langue)}
        </h2>
      </Link>
      <p lang={langue} className="mt-1 font-serif text-[0.9375rem] italic text-muted-foreground">
        {composerSelonLangue(auteur, langue)}
      </p>
      <p className="capitales mt-2 text-muted-foreground">
        {metadonnees.map((m, i) => (
          <span key={m}>
            {i > 0 && <span aria-hidden="true"> · </span>}
            {/* Une donnée ne se coupe pas (« 3 chapitres ») : la ligne se coupe aux points. */}
            <span className="whitespace-nowrap">{m}</span>
          </span>
        ))}
      </p>
    </article>
  );
}
