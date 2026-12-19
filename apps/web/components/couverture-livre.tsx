import type { CSSProperties } from "react";
import { couvertureDe } from "@/lib/couverture";
import { apostrophes, typographier } from "@/lib/typographie";
import { cn } from "@/lib/utils";

type CouvertureLivreProps = {
  titre: string;
  auteur: string;
  langue: string;
  className?: string;
};

// Couverture générée d'un livre, déterministe et décorative : aria-hidden, car le titre et
// l'auteur sont lus dans la carte qui l'accompagne, avec l'année et la langue (qui ne
// figurent pas sur la couverture : à cette taille, elles seraient illisibles).
// lang : la césure des titres suit la langue du livre.
export function CouvertureLivre({ titre, auteur, langue, className }: CouvertureLivreProps) {
  const c = couvertureDe({ titre, auteur });
  const style = { "--toile": `var(--toile-${c.toile})` } as CSSProperties;
  // Un texte français est composé à la française ; les autres ne reçoivent que
  // l'apostrophe typographique.
  const composer = langue === "fr" ? typographier : apostrophes;

  const titreEl = (
    <p className="couverture-titre" data-taille={c.tailleTitre}>
      {composer(titre)}
    </p>
  );
  const auteurEl = <p className="couverture-auteur">{composer(auteur)}</p>;

  return (
    <div
      aria-hidden="true"
      lang={langue}
      className={cn("couverture", className)}
      data-toile={c.toile}
      data-composition={c.composition}
      data-ton={c.ton}
      style={style}
    >
      {c.composition === "filets" && (
        <div className="couverture-corps items-center justify-between text-center">
          <div className="w-full space-y-[1.4cqi]">
            <span className="couverture-filet" />
            <span className="couverture-filet-fin" />
          </div>
          <div className="space-y-[5cqi]">
            {titreEl}
            {auteurEl}
          </div>
          <div className="w-full space-y-[1.4cqi]">
            <span className="couverture-filet-fin" />
            <span className="couverture-filet" />
          </div>
        </div>
      )}

      {c.composition === "cadre" && (
        <>
          <span className="couverture-cadre" />
          <div className="couverture-corps items-center justify-center gap-[6cqi] px-[5cqi] text-center">
            {titreEl}
            <span className="couverture-filet-fin w-[18cqi]" />
            {auteurEl}
          </div>
        </>
      )}

      {c.composition === "bandeau" && (
        <div className="couverture-corps justify-between">
          <span className="couverture-filet-fin w-[22cqi]" />
          <div className="couverture-bandeau">{titreEl}</div>
          {auteurEl}
        </div>
      )}

      {c.composition === "lettrine" && (
        <>
          <span className="couverture-lettrine">{c.initiale}</span>
          <div className="couverture-corps">
            <div className="space-y-[4cqi]">
              {titreEl}
              {auteurEl}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
