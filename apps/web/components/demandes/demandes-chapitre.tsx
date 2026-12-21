import { FormulairesDemande } from "@/components/demandes/formulaires-demande";
import type { ChapitreTexte } from "@/lib/api/types";
import { nouvelleCle } from "@/lib/demandes/formulaire";
import { adresseChapitre } from "@/lib/lecture";
import type { Resultat } from "@/lib/livre-charge";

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
