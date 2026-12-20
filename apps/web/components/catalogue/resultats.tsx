import { redirect } from "next/navigation";
import { Annoncer } from "@/components/catalogue/annonce";
import { CarteLivre } from "@/components/catalogue/carte-livre";
import { AucunResultat, CatalogueVide, EtatErreur } from "@/components/catalogue/etats";
import { Pagination } from "@/components/catalogue/pagination";
import { listerLivres } from "@/lib/api/client";
import { estErreurApi, type ErreurApi } from "@/lib/api/erreur-api";
import type { Livre, Page } from "@/lib/api/types";
import { nombrePages, TAILLE_PAGE } from "@/lib/catalogue/pagination";
import { urlCatalogue, type CriteresCatalogue } from "@/lib/catalogue/parametres";
import { nomLangue } from "@/lib/langues";

// Résultats du catalogue, chargés dans un Suspense : livres, catalogue vide, aucun résultat
// ou erreur. Les erreurs de la passerelle restent dans la page ; une autre erreur remonte à
// app/error.tsx.
async function charger(criteres: CriteresCatalogue): Promise<Page<Livre> | ErreurApi> {
  try {
    return await listerLivres({ ...criteres, taille: TAILLE_PAGE });
  } catch (e) {
    if (estErreurApi(e)) return e;
    throw e;
  }
}

export async function Resultats({ criteres }: { criteres: CriteresCatalogue }) {
  const resultat = await charger(criteres);
  if (estErreurApi(resultat)) return <EtatErreur erreur={resultat} />;

  // Page au-delà de la dernière : on va à la dernière. Un catalogue vide n'a qu'une page,
  // et la page 1 n'est jamais redirigée : aucune boucle possible.
  const nbPages = nombrePages(resultat.total, TAILLE_PAGE);
  if (criteres.page > nbPages) redirect(urlCatalogue({ ...criteres, page: nbPages }));

  if (resultat.total === 0) {
    return criteres.q || criteres.langue ? <AucunResultat criteres={criteres} /> : <CatalogueVide />;
  }

  return (
    <section aria-labelledby="titre-resultats">
      <h2 id="titre-resultats" className="sr-only">
        Livres
      </h2>
      <Annoncer texte={texteCompte(resultat.total, criteres)} />
      <p id="compte-resultats" tabIndex={-1} className="mt-6 w-fit text-[0.9375rem] text-muted-foreground">
        <Compte total={resultat.total} criteres={criteres} />
      </p>
      <ul className="mt-6 grid grid-cols-2 gap-x-5 gap-y-10 sm:mt-8 sm:grid-cols-3 sm:gap-x-6 md:grid-cols-4 xl:grid-cols-6">
        {resultat.elements.map((livre) => (
          <li key={livre.id}>
            <CarteLivre livre={livre} />
          </li>
        ))}
      </ul>
      <Pagination criteres={criteres} nbPages={nbPages} />
    </section>
  );
}

// « 3 livres en anglais pour « phare » » : le nombre, la langue et la recherche en cours.
function nombreLivres(total: number): string {
  return total === 1 ? "1 livre" : `${total.toLocaleString("fr")} livres`;
}

// La même phrase, en texte seul, pour la zone d'annonce.
function texteCompte(total: number, criteres: CriteresCatalogue): string {
  const langue = criteres.langue ? ` en ${nomLangue(criteres.langue)}` : "";
  const recherche = criteres.q ? ` pour « ${criteres.q} »` : "";
  return `${nombreLivres(total)}${langue}${recherche}`;
}

function Compte({ total, criteres }: { total: number; criteres: CriteresCatalogue }) {
  const nombre = nombreLivres(total);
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
