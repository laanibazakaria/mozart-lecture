// Vérification du chapitre (F6), au-dessus du loading.tsx du lecteur : un numéro mal formé
// (« abc », « 0 », « 01 ») ou absent de la table donne un vrai 404, attrapé par
// app/livres/[id]/lire/not-found.tsx. Le livre est déjà vérifié par app/livres/[id]/layout.tsx.
// Une table injoignable n'est pas jugée ici : la page affiche l'état d'erreur. Ce layout est
// rendu en même temps que celui du livre : il vérifie lui aussi l'identifiant avant tout appel.
import { notFound } from "next/navigation";
import { estUuid } from "@/lib/api/validation";
import { voisins } from "@/lib/lecture";
import { chargerChapitres, chargerTexte } from "@/lib/livre-charge";
import { lireNumero } from "@/lib/livre";

export default async function LayoutChapitre({
  children,
  params,
}: LayoutProps<"/livres/[id]/lire/[numero]">) {
  const { id, numero: brut } = await params;
  const numero = lireNumero(brut);
  if (!estUuid(id) || numero === null) notFound();

  // Le texte part dès maintenant (même appel mémorisé que la page), sans être attendu : il
  // se charge pendant la lecture de la table. Appel en trop, gardé volontairement : pour un
  // numéro absent de la table ou un livre refusé par le layout du livre (rendu en même
  // temps), ce texte est demandé pour rien ; la passerelle répond 404, et la page normale
  // gagne la durée d'un appel.
  chargerTexte(id, numero).catch(() => undefined);
  const chapitres = await chargerChapitres(id);
  if (chapitres.ok && !voisins(chapitres.donnees, numero)) notFound();

  return children;
}
