// Fiche d'un livre : /livres/{id}. Publique.
// Le livre est vérifié par app/livres/[id]/layout.tsx, au-dessus du loading.tsx : un livre
// inconnu, mal formé ou brouillon y donne un vrai 404. Ici, le livre (mémorisé) est déjà
// lu ; une panne tient lieu de page. Les chapitres arrivent dans un Suspense (squelette).
// Next.js rend la page en même temps que son layout : elle garde donc ses propres gardes,
// pour ne jamais appeler la passerelle avec un identifiant mal formé.
import { Suspense, ViewTransition } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ErreurFiche } from "@/components/livre/etats";
import {
  classeConteneurFiche,
  Commencer,
  FicheLivre,
  RetourCatalogue,
  SqueletteCommencer,
} from "@/components/livre/fiche-livre";
import { SqueletteTable, TableDesMatieres } from "@/components/livre/table-des-matieres";
import { estUuid } from "@/lib/api/validation";
import { chargerChapitres, chargerLivre, estPublic } from "@/lib/livre-charge";
import { composerSelonLangue } from "@/lib/typographie";

export async function generateMetadata({ params }: PageProps<"/livres/[id]">): Promise<Metadata> {
  const { id } = await params;
  if (!estUuid(id)) return { title: "Livre introuvable" };
  const resultat = await chargerLivre(id);
  if (!resultat.ok) {
    return { title: resultat.erreur.genre === "introuvable" ? "Livre introuvable" : "Fiche indisponible" };
  }
  const livre = resultat.donnees;
  if (!estPublic(livre)) return { title: "Livre introuvable" };
  const composer = (texte: string) => composerSelonLangue(texte, livre.langue);
  return {
    title: `${composer(livre.titre)}, ${composer(livre.auteur)}`,
    description: livre.resume ?? undefined,
  };
}

export default async function PageFiche({ params }: PageProps<"/livres/[id]">) {
  const { id } = await params;
  if (!estUuid(id)) notFound();

  // Déjà lancés par le layout : mêmes appels mémorisés, sans second aller-retour.
  const chapitres = chargerChapitres(id);
  const livre = await chargerLivre(id);
  // Le layout a déjà répondu 404 dans ces cas ; ces gardes ne servent qu'à la page.
  if (!livre.ok && livre.erreur.genre === "introuvable") notFound();
  if (livre.ok && !estPublic(livre.donnees)) notFound();

  return (
    <div className={classeConteneurFiche}>
      <RetourCatalogue />

      {livre.ok ? (
        <div className="mt-4 sm:mt-8">
          <FicheLivre
            livre={livre.donnees}
            commencer={
              <Suspense fallback={<SqueletteCommencer />}>
                <Commencer livreId={id} chapitres={chapitres} />
              </Suspense>
            }
            table={
              <Suspense
                fallback={
                  <ViewTransition exit="fondu-sortie" default="none">
                    <SqueletteTable />
                  </ViewTransition>
                }
              >
                <ViewTransition enter="fondu-entree" default="none">
                  <TableDesMatieres livreId={id} langue={livre.donnees.langue} chapitres={chapitres} />
                </ViewTransition>
              </Suspense>
            }
          />
        </div>
      ) : (
        <ErreurFiche erreur={livre.erreur} />
      )}
    </div>
  );
}
