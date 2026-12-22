// Espace enseignant : /enseignant/livres/{id}, la fiche de travail d'un livre (F5, étape 2
// sur 2) : la fiche et son statut, quel que soit ce statut (GET /api/v1/livres/{id}). La
// fiche publique d'un brouillon, elle, reste introuvable (EF-07). Réservée aux enseignants,
// comme /enseignant/livres. `?cree=1` : la fiche vient d'être créée (mention et focus).
// Dessous, l'étape du texte : l'import (PUT multipart), puis le suivi jusqu'à
// « disponible » (router.refresh() toutes les 2 s, qui relit la fiche) et le lien vers la
// fiche publique. L'accès et l'existence sont jugés par le layout, au-dessus du
// loading.tsx (vrai 404) ; ici, la fiche (mémorisée) est déjà lue.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ErreurEnseignant } from "@/components/enseignant/etats";
import { FicheTravail, ID_TITRE_LIVRE } from "@/components/enseignant/fiche-travail";
import { FocusAuMontage } from "@/components/enseignant/focus-au-montage";
import { RepereEnseignant } from "@/components/enseignant/repere";
import { SectionTexte } from "@/components/enseignant/section-texte";
import { lireSession } from "@/lib/api/client";
import { estUuid } from "@/lib/api/validation";
import { ADRESSE_ESPACE_ENSEIGNANT } from "@/lib/enseignant/formulaire-livre";
import { lireCree } from "@/lib/enseignant/statut";
import { chargerLivre } from "@/lib/livre-charge";
import { composerSelonLangue } from "@/lib/typographie";

export async function generateMetadata({ params }: PageProps<"/enseignant/livres/[id]">): Promise<Metadata> {
  const { id } = await params;
  // Un étudiant voit l'état « réservé aux enseignants » (layout), quel que soit le livre.
  const session = await lireSession();
  if (!session.connecte || session.utilisateur.role !== "enseignant") return { title: "Espace enseignant" };
  if (!estUuid(id)) return { title: "Livre introuvable" };
  const livre = await chargerLivre(id);
  if (!livre.ok) {
    return { title: livre.erreur.genre === "introuvable" ? "Livre introuvable" : "Espace enseignant" };
  }
  return { title: `${composerSelonLangue(livre.donnees.titre, livre.donnees.langue)} · Espace enseignant` };
}

export default async function PageLivreEnseignant({
  params,
  searchParams,
}: PageProps<"/enseignant/livres/[id]">) {
  const { id } = await params;
  const { cree: brut } = await searchParams;

  // Garanti par le layout ; le garde reste pour le typage.
  if (!estUuid(id)) notFound();
  const resultat = await chargerLivre(id);
  if (!resultat.ok) {
    if (resultat.erreur.genre === "introuvable") notFound();
    return <ErreurEnseignant erreur={resultat.erreur} titre="La fiche de ce livre est indisponible" />;
  }
  const cree = lireCree(brut);

  return (
    <div className="atelier-page">
      <div className="max-w-[56rem]">
        <RepereEnseignant retour={{ href: ADRESSE_ESPACE_ENSEIGNANT, libelle: "Ajouter un livre" }} etape={2} />
        <div className="atelier-ouverture">
          <FicheTravail livre={resultat.donnees} cree={cree} suite={<SectionTexte livre={resultat.donnees} />} />
        </div>
        {cree && <FocusAuMontage id={ID_TITRE_LIVRE} />}
      </div>
    </div>
  );
}
