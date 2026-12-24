import Link from "next/link";
import { CouvertureLivre } from "@/components/couverture-livre";
import type { Livre } from "@/lib/api/types";
import { libelleLangue } from "@/lib/langues";
import { composerSelonLangue } from "@/lib/typographie";

type CarteLivreProps = {
  livre: Pick<Livre, "id" | "titre" | "auteur" | "annee" | "langue" | "nbChapitres">;
};

const chapitres = (n: number) => (n <= 1 ? `${n} chapitre` : `${n} chapitres`);

// Carte d'un livre du catalogue (direction Atelier) : une carte blanche, la couverture sur
// un fond d'atelier, puis le titre, l'auteur et l'année, et deux étiquettes (langue,
// chapitres). Le titre est le lien ; son ::after couvre toute la carte, qui est cliquable
// sans que le lien lise autre chose que le titre.
export function CarteLivre({ livre }: CarteLivreProps) {
  const { id, titre, auteur, annee, langue, nbChapitres } = livre;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-input has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-ring">
      <div className="bg-muted px-[18%] pt-5 pb-4 sm:pt-6">
        <CouvertureLivre
          titre={titre}
          auteur={auteur}
          langue={langue}
          className="transition-transform duration-200 ease-out group-hover:-translate-y-1"
        />
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
        <h2 lang={langue} className="text-base leading-snug">
          <Link
            href={`/livres/${id}`}
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            {composerSelonLangue(titre, langue)}
          </Link>
        </h2>
        <p lang={langue} className="text-sm text-muted-foreground">
          {composerSelonLangue(auteur, langue)}
          {annee !== null && <span className="tabular-nums"> · {annee}</span>}
        </p>
        <p className="mt-auto flex flex-wrap gap-1.5 pt-2 text-xs font-medium">
          <span className="rounded-md bg-accent px-2 py-0.5 text-accent-foreground">{libelleLangue(langue)}</span>
          <span className="rounded-md bg-accent px-2 py-0.5 text-accent-foreground tabular-nums">
            {chapitres(nbChapitres)}
          </span>
        </p>
      </div>
    </article>
  );
}
