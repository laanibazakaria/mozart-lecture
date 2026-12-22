// L'accès à l'ajout d'un livre (F6), au-dessus du loading.tsx : un étudiant, une session
// refusée ou une panne voient leur état aussitôt, jamais le squelette du formulaire.
import { etatAccesEnseignant } from "@/components/enseignant/acces";
import { ADRESSE_ESPACE_ENSEIGNANT } from "@/lib/enseignant/formulaire-livre";

export default async function LayoutAjoutLivre({ children }: LayoutProps<"/enseignant/livres">) {
  const refus = await etatAccesEnseignant(ADRESSE_ESPACE_ENSEIGNANT);
  return refus ?? children;
}
