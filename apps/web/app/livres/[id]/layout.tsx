// Vérification du livre, commune à la fiche et au lecteur (F6). Un layout n'est pas
// enveloppé par le loading.tsx de son propre segment (documentation de Next.js 16,
// loading.md) : ce notFound() s'exécute donc avant le début du flux, et la réponse est un
// vrai 404 (identifiant mal formé, livre inconnu, brouillon : EF-07). Il est attrapé par
// app/livres/not-found.tsx, au segment parent. Une panne de la passerelle n'est pas jugée
// ici : la page l'affiche, avec la référence. Les appels sont mémorisés le temps de la
// requête (cache de React) : la page relit le même livre sans second appel.
import { notFound } from "next/navigation";
import { estUuid } from "@/lib/api/validation";
import { chargerChapitres, chargerLivre, estPublic } from "@/lib/livre-charge";

export default async function LayoutLivre({ children, params }: LayoutProps<"/livres/[id]">) {
  const { id } = await params;
  if (!estUuid(id)) notFound();

  // La table part en même temps que le livre : la fiche et le lecteur en ont besoin, et la
  // relisent (même appel mémorisé). Un rejet inattendu (un bogue) remonte par leur lecture,
  // pas par celle-ci, qui n'attend rien.
  chargerChapitres(id).catch(() => undefined);
  const livre = await chargerLivre(id);
  if (!livre.ok && livre.erreur.genre === "introuvable") notFound();
  if (livre.ok && !estPublic(livre.donnees)) notFound();

  return children;
}
