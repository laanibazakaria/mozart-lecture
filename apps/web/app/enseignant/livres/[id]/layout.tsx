// Accès puis existence (F6), au-dessus du loading.tsx de la fiche de travail : un livre
// inconnu ou un identifiant mal formé donnent un vrai 404, attrapé par
// app/enseignant/livres/not-found.tsx. L'accès est jugé d'abord, comme avant : un étudiant
// voit l'état « Cet espace est réservé aux enseignants », quel que soit l'identifiant. Une
// panne de la passerelle n'est pas jugée ici : la page l'affiche, avec la référence.
import { notFound } from "next/navigation";
import { etatAccesEnseignant } from "@/components/enseignant/acces";
import { estUuid } from "@/lib/api/validation";
import { adresseLivreEnseignant } from "@/lib/enseignant/formulaire-livre";
import { chargerLivre } from "@/lib/livre-charge";

export default async function LayoutLivreEnseignant({
  children,
  params,
}: LayoutProps<"/enseignant/livres/[id]">) {
  const { id } = await params;

  // La fiche part en même temps que la session (appel mémorisé, relu par la page).
  const livre = estUuid(id) ? chargerLivre(id) : null;
  const refus = await etatAccesEnseignant(adresseLivreEnseignant(id));
  if (refus) return refus;
  if (!livre) notFound();
  const resultat = await livre;
  if (!resultat.ok && resultat.erreur.genre === "introuvable") notFound();

  return children;
}
