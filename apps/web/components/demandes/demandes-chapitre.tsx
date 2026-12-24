import { FormulairesDemande } from "@/components/demandes/formulaires-demande";
import type { ChapitreTexte } from "@/lib/api/types";
import { nouvelleCle } from "@/lib/demandes/formulaire";
import { adresseChapitre } from "@/lib/lecture";
import type { Resultat } from "@/lib/livre-charge";
import { Barre } from "@/components/squelette";

// Les demandes d'un chapitre, rendues par le serveur une fois le texte arrivé : sans texte
// (jeton refusé, texte injoignable), on ne propose ni résumé ni audio. Les deux clés
// d'idempotence sont créées ici, au rendu du formulaire, jamais au clic.

type Props = {
  livreId: string;
  numero: number;
  texte: Promise<Resultat<ChapitreTexte>>;
};

export async function DemandesChapitre({ livreId, numero, texte }: Props) {
  const resultat = await texte;
  if (!resultat.ok) return null;
  const cles = { RESUME: nouvelleCle(), AUDIO: nouvelleCle() };
  return (
    <FormulairesDemande
      livreId={livreId}
      numero={numero}
      adresse={adresseChapitre(livreId, numero)}
      cles={cles}
    />
  );
}

/**
 * En attendant le texte (F6) : la place des deux boutons, à leur taille exacte (libellés
 * invisibles, même grille), pour que le texte ne descende pas quand ils arrivent. Squelette
 * du loading.tsx du lecteur et repli du Suspense de la page. Avec un jeton refusé, les
 * boutons ne viennent pas : la place se referme (cas rare, la page invite à se connecter).
 */
export function SqueletteDemandes() {
  return (
    <div lang="fr" aria-hidden="true" className="lecteur-demandes">
      <div className="lecteur-demandes-boutons">
        {["Résumer ce chapitre", "Écouter ce chapitre"].map((libelle) => (
          <Barre
            key={libelle}
            className="flex h-11 items-center justify-center gap-2 rounded-[0.625rem] border border-transparent px-4 text-[0.9375rem] font-medium max-[479.98px]:w-full"
          >
            <span className="invisible size-4" />
            <span className="invisible">{libelle}</span>
          </Barre>
        ))}
      </div>
    </div>
  );
}
