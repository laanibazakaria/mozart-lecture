// Fiche d'un livre : /livres/{id}. Publique.
// La page attend le livre avant de répondre : un livre inconnu (ou un brouillon) donne un
// vrai 404, et non une page « introuvable » servie en 200 après le début du streaming. Les
// chapitres, chargés en même temps, arrivent ensuite dans un Suspense (squelette).
import { Suspense, ViewTransition } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ErreurFiche } from "@/components/livre/etats";
import { Commencer, FicheLivre, SqueletteCommencer } from "@/components/livre/fiche-livre";
import { SqueletteTable, TableDesMatieres } from "@/components/livre/table-des-matieres";
import { estUuid } from "@/lib/api/validation";
import { chargerChapitres, chargerLivre, estPublic } from "@/lib/livre-charge";
import { composerSelonLangue } from "@/lib/typographie";

export async function generateMetadata({ params }: PageProps<"/livres/[id]">): Promise<Metadata> {
  const { id } = await params;
  if (!estUuid(id)) return { title: "Livre introuvable" };
  const resultat = await chargerLivre(id);
  if (!resultat.ok) {
    return { title: resultat.erreur.genre === "introuvable" ? "Livre introuvable" : "Fiche du livre" };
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

  // Les deux appels partent ensemble ; seul le livre est attendu avant de répondre.
  const chapitres = chargerChapitres(id);
  const livre = await chargerLivre(id);

  if (!livre.ok && livre.erreur.genre === "introuvable") notFound();
  // Un brouillon n'est pas encore public (EF-07) : introuvable. À revoir en F5.
  if (livre.ok && !estPublic(livre.donnees)) notFound();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-4 sm:px-6 sm:pt-10 lg:px-8">
      <Link
        href="/"
        className="-ml-1 inline-flex h-11 items-center gap-1.5 rounded-sm px-1 text-[0.9375rem] text-muted-foreground hover:text-foreground sm:h-9"
      >
        <span aria-hidden="true">←</span> Catalogue
      </Link>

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
