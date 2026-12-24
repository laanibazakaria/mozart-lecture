import { FormulaireImport } from "@/components/enseignant/formulaire-import";
import { RappelFormat } from "@/components/enseignant/rappel-format";
import type { Livre } from "@/lib/api/types";
import { typographier } from "@/lib/typographie";

// L'étape du texte (F5, section 15 de la charte), sous la fiche de travail, dans une carte :
// le formulaire d'import et, tout près, le rappel du format (à droite dès 1 024 px, dessous en mobile ; le
// lien « Voir le format attendu » y mène).
export function SectionTexte({ livre }: { livre: Livre }) {
  return (
    <section aria-labelledby="titre-texte" className="import">
      <div className="import-colonne">
        <h2 id="titre-texte" className="text-xl sm:text-2xl">
          Le texte
        </h2>
        <p className="mt-2 text-[0.9375rem] text-muted-foreground sm:text-base">
          {typographier(
            livre.statut === "brouillon"
              ? "Choisissez le fichier du livre, puis importez-le."
              : "Vous pouvez importer une nouvelle version du texte.",
          )}
        </p>
        <FormulaireImport
          livreId={livre.id}
          statut={livre.statut}
          majLe={livre.majLe}
          nbChapitres={livre.nbChapitres}
        />
      </div>
      <RappelFormat />
    </section>
  );
}
