// Lecteur : /livres/{id}/lire/{numero}. Le texte est réservé aux connectés.
// La page attend le livre et sa table (appels publics) avant de répondre : un livre inconnu
// ou brouillon, un numéro mal formé ou hors de la table donnent un vrai 404. Le texte,
// demandé en même temps, arrive ensuite dans un Suspense local (pas de loading.tsx).
// Sans cookie de session, proxy.ts renvoie vers /connexion avant la page. Avec un cookie que
// la passerelle refuse (401), un état invite à se connecter, sans redirection.
// Sous l'ouverture du chapitre, les demandes de résumé et d'audio (F4).
import { Suspense, ViewTransition } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DemandesChapitre } from "@/components/demandes/demandes-chapitre";
import { ErreurLecteur, SqueletteTexte } from "@/components/lecteur/etats";
import { FinDeChapitre, TexteChapitre } from "@/components/lecteur/texte-chapitre";
import type { ErreurApi } from "@/lib/api/erreur-api";
import { estUuid } from "@/lib/api/validation";
import { voisins } from "@/lib/lecture";
import { chargerChapitres, chargerLivre, chargerTexte, estPublic } from "@/lib/livre-charge";
import { dureeLecture, formaterMots, lireNumero, MOTS_PAR_MINUTE } from "@/lib/livre";
import { composerSelonLangue } from "@/lib/typographie";

type Props = PageProps<"/livres/[id]/lire/[numero]">;

function PageEnErreur({ erreur }: { erreur: ErreurApi }) {
  return (
    <div className="lecteur-page">
      <ErreurLecteur erreur={erreur} />
    </div>
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, numero: brut } = await params;
  const numero = lireNumero(brut);
  if (!estUuid(id) || numero === null) return { title: "Chapitre introuvable" };
  const [livre, chapitres] = await Promise.all([chargerLivre(id), chargerChapitres(id)]);
  if (!livre.ok || !chapitres.ok) return { title: "Lecture" };
  const v = voisins(chapitres.donnees, numero);
  if (!estPublic(livre.donnees) || !v) return { title: "Chapitre introuvable" };
  const composer = (texte: string) => composerSelonLangue(texte, livre.donnees.langue);
  return { title: `${composer(v.courant.titre)} — ${composer(livre.donnees.titre)}` };
}

export default async function PageLecteur({ params }: Props) {
  const { id, numero: brut } = await params;
  const numero = lireNumero(brut);
  if (!estUuid(id) || numero === null) notFound();

  // Les trois appels partent ensemble ; seuls le livre et sa table sont attendus ici.
  const texte = chargerTexte(id, numero);
  const [livre, chapitres] = await Promise.all([chargerLivre(id), chargerChapitres(id)]);

  if (!livre.ok && livre.erreur.genre === "introuvable") notFound();
  // Un brouillon n'est pas encore public (EF-07), comme sur la fiche. À revoir en F5.
  if (livre.ok && !estPublic(livre.donnees)) notFound();

  // Sans le livre ou sans sa table, impossible de dire si le chapitre existe : l'état
  // tient lieu de page, avec la référence et un nouvel essai.
  if (!livre.ok) return <PageEnErreur erreur={livre.erreur} />;
  if (!chapitres.ok) return <PageEnErreur erreur={chapitres.erreur} />;

  const position = voisins(chapitres.donnees, numero);
  if (!position) notFound();

  const { titre: titreLivre, langue } = livre.donnees;
  const { courant, total } = position;
  const composer = (t: string) => composerSelonLangue(t, langue);
  const duree = dureeLecture(courant.nbMots);

  return (
    <div className="lecteur-page">
      {/* Repère : le livre (retour à la fiche) et la position du chapitre. */}
      <nav aria-label="Repère" className="lecteur-repere">
        <Link
          href={`/livres/${id}`}
          className="-ml-1 inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-sm px-1 text-[0.9375rem] text-muted-foreground hover:text-foreground sm:min-h-9"
        >
          <span aria-hidden="true">←</span>
          <span lang={langue} className="truncate font-serif text-base italic">
            {composer(titreLivre)}
          </span>
        </Link>
        <p className="capitales shrink-0 text-muted-foreground">
          Chapitre {courant.numero} sur {total}
        </p>
      </nav>

      <ViewTransition
        key={numero}
        enter={{ chapitre: "fondu-entree", default: "none" }}
        exit={{ chapitre: "fondu-sortie", default: "none" }}
        default="none"
      >
        <div>
          <article lang={langue} className="lecteur" aria-labelledby="titre-chapitre">
            <header className="lecteur-ouverture">
              <h1 id="titre-chapitre" tabIndex={-1}>
                <span lang="fr" className="sr-only">
                  Chapitre {courant.numero} :{" "}
                </span>
                {composer(courant.titre)}
              </h1>
              {duree && (
                <p lang="fr" className="mt-3 text-[0.9375rem] text-muted-foreground tabular-nums sm:mt-4">
                  {courant.nbMots < MOTS_PAR_MINUTE ? duree : `environ ${duree}`}
                  <span aria-hidden="true" className="mx-2">·</span>
                  <span className="sr-only">, </span>
                  {formaterMots(courant.nbMots)}
                </p>
              )}
              {/* Résumer ou écouter, avant le texte (F4) : seulement si le texte est arrivé. */}
              <Suspense fallback={null}>
                <DemandesChapitre livreId={id} numero={numero} texte={texte} />
              </Suspense>
            </header>

            <Suspense fallback={<SqueletteTexte />}>
              <TexteChapitre livreId={id} numero={numero} langue={langue} texte={texte} />
            </Suspense>
          </article>

          <Suspense fallback={null}>
            <FinDeChapitre livreId={id} langue={langue} voisins={position} texte={texte} />
          </Suspense>
        </div>
      </ViewTransition>
    </div>
  );
}
