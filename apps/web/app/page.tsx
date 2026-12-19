// Page d'accueil : le catalogue. Recherche, filtre de langue et pagination vivent dans l'URL
// (?q=…&langue=…&page=…), qui est d'abord ramenée à sa forme canonique.
import { redirect } from "next/navigation";
import { CarteLivre } from "@/components/catalogue/carte-livre";
import { FiltreLangue } from "@/components/catalogue/filtre-langue";
import { Pagination } from "@/components/catalogue/pagination";
import { Recherche } from "@/components/catalogue/recherche";
import { listerLivres } from "@/lib/api/client";
import { estErreurApi, type ErreurApi } from "@/lib/api/erreur-api";
import type { Livre, Page } from "@/lib/api/types";
import { nombrePages, TAILLE_PAGE } from "@/lib/catalogue/pagination";
import {
  lireCriteres,
  redirectionCanonique,
  urlCatalogue,
  type CriteresCatalogue,
  type ParametresRecus,
} from "@/lib/catalogue/parametres";
import { nomLangue } from "@/lib/langues";

type PageCatalogueProps = {
  searchParams: Promise<ParametresRecus>;
};

export default async function PageCatalogue({ searchParams }: PageCatalogueProps) {
  const recus = await searchParams;
  const canonique = redirectionCanonique(recus);
  if (canonique) redirect(canonique);
  const criteres = lireCriteres(recus);

  let resultat: Page<Livre> | null = null;
  let erreur: ErreurApi | null = null;
  try {
    resultat = await listerLivres({ ...criteres, taille: TAILLE_PAGE });
  } catch (e) {
    if (!estErreurApi(e)) throw e;
    erreur = e;
  }

  // Page au-delà de la dernière : on va à la dernière. Un catalogue vide n'a qu'une page,
  // et la page 1 n'est jamais redirigée : aucune boucle possible.
  if (resultat && criteres.page > 1) {
    const derniere = nombrePages(resultat.total, TAILLE_PAGE);
    if (criteres.page > derniere) redirect(urlCatalogue({ ...criteres, page: derniere }));
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 sm:pt-16 lg:px-8">
      <header className="max-w-2xl">
        <h1 className="text-[2.5rem] sm:text-5xl">Catalogue</h1>
        <p className="mt-3 text-muted-foreground sm:text-lg">
          Des livres du domaine public, à lire chapitre par chapitre, à résumer ou à écouter.
        </p>
      </header>

      <div className="mt-8 flex flex-col gap-5 border-b sm:mt-10 sm:gap-6 border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
        <Recherche q={criteres.q} langue={criteres.langue} />
        <FiltreLangue q={criteres.q} langue={criteres.langue} />
      </div>

      {erreur ? (
        <section aria-labelledby="titre-erreur" className="mt-10 max-w-xl">
          <h2 id="titre-erreur" className="text-2xl">
            Le catalogue est indisponible
          </h2>
          <p className="mt-2 text-muted-foreground">{erreur.messageUtilisateur}</p>
          <p className="capitales mt-4 text-muted-foreground">Référence {erreur.requestId}</p>
        </section>
      ) : (
        resultat && (
          <section aria-labelledby="titre-resultats">
            <h2 id="titre-resultats" className="sr-only">
              Livres
            </h2>
            <p aria-live="polite" className="mt-6 text-[0.9375rem] text-muted-foreground">
              <Compte total={resultat.total} criteres={criteres} />
            </p>
            {resultat.elements.length > 0 && (
              <ul className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 sm:gap-x-6 md:grid-cols-4 xl:grid-cols-6">
                {resultat.elements.map((livre) => (
                  <li key={livre.id}>
                    <CarteLivre livre={livre} />
                  </li>
                ))}
              </ul>
            )}
            <Pagination criteres={criteres} nbPages={nombrePages(resultat.total, TAILLE_PAGE)} />
          </section>
        )
      )}
    </div>
  );
}

// « 3 livres en anglais pour « phare » » : le nombre, la langue et la recherche en cours.
function Compte({ total, criteres }: { total: number; criteres: CriteresCatalogue }) {
  const nombre =
    total === 0 ? "Aucun livre" : total === 1 ? "1 livre" : `${total.toLocaleString("fr")} livres`;
  return (
    <>
      <span className="font-semibold text-foreground">{nombre}</span>
      {criteres.langue && ` en ${nomLangue(criteres.langue)}`}
      {criteres.q && (
        <>
          {" pour «\u00A0"}
          <span className="font-serif text-base italic text-mise-en-avant-texte">{criteres.q}</span>
          {"\u00A0»"}
        </>
      )}
    </>
  );
}
