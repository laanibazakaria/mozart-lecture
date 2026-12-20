import Link from "next/link";
import type { ReactNode } from "react";
import { Annoncer } from "@/components/catalogue/annonce";
import { BoutonReessayer } from "@/components/catalogue/bouton-reessayer";
import type { ErreurApi, GenreErreur } from "@/lib/api/erreur-api";
import { urlCatalogue, type CriteresCatalogue } from "@/lib/catalogue/parametres";
import { nomLangue } from "@/lib/langues";

// États du catalogue autres que « des livres à montrer » : catalogue vide, aucun résultat,
// erreur. Chacun dit ce qui se passe et propose une suite.

const classeLienSortie =
  "inline-flex h-11 items-center rounded-sm text-[0.9375rem] font-medium text-foreground underline decoration-muted-foreground decoration-1 underline-offset-4 hover:decoration-foreground hover:decoration-2 sm:h-9";

function Etat({ titre, role, children }: { titre: ReactNode; role?: "alert"; children: ReactNode }) {
  return (
    <section role={role} aria-labelledby="titre-etat" className="mt-8 max-w-xl border-t-2 border-foreground/85 pt-6 dark:border-foreground/60 sm:mt-12">
      <h2 id="titre-etat" tabIndex={-1} className="w-fit text-2xl sm:text-3xl">
        {titre}
      </h2>
      {children}
    </section>
  );
}

export function CatalogueVide() {
  return (
    <Etat titre="Les rayons sont encore vides">
      <Annoncer texte="Les rayons sont encore vides" />
      <p className="mt-3 text-muted-foreground">
        Aucun livre n’est disponible pour le moment. Les textes sont ajoutés un par un ;
        revenez bientôt.
      </p>
    </Etat>
  );
}

export function AucunResultat({ criteres }: { criteres: CriteresCatalogue }) {
  const { q, langue } = criteres;
  const langueTexte = langue ? ` en ${nomLangue(langue)}` : "";
  const sorties: { href: string; libelle: string }[] = [];
  if (q && langue) sorties.push({ href: urlCatalogue({ q }), libelle: "Chercher dans toutes les langues" });
  if (q) sorties.push({ href: urlCatalogue({ langue }), libelle: "Effacer la recherche" });
  if (!q && langue) sorties.push({ href: "/", libelle: "Voir toutes les langues" });
  if (q && langue) sorties.push({ href: "/", libelle: "Voir tout le catalogue" });

  return (
    <Etat
      titre={
        <>
          Aucun livre{langueTexte}
          {q && (
            <>
              {" pour «\u00A0"}
              <span className="italic text-mise-en-avant-texte">{q}</span>
              {"\u00A0»"}
            </>
          )}
        </>
      }
    >
      <Annoncer texte={`Aucun livre${langueTexte}${q ? ` pour « ${q} »` : ""}`} />
      <p className="mt-3 text-muted-foreground">
        {q
          ? "La recherche porte sur le titre et l’auteur. Vérifiez l’orthographe, ou essayez un seul mot."
          : "Aucun livre de cette langue n’est encore disponible."}
      </p>
      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1">
        {sorties.map((s) => (
          <li key={s.libelle}>
            <Link href={s.href} className={classeLienSortie}>
              {s.libelle}
            </Link>
          </li>
        ))}
      </ul>
    </Etat>
  );
}

const TITRES_ERREUR: Partial<Record<GenreErreur, string>> = {
  delai: "Le catalogue tarde à répondre",
  injoignable: "Le catalogue est injoignable",
  passerelle: "Le catalogue rencontre un problème",
  "trop-de-requetes": "Le catalogue est très sollicité",
  "reponse-invalide": "Le catalogue a répondu de façon inattendue",
  "requete-invalide": "Cette recherche n’a pas pu être traitée",
};

export function EtatErreur({ erreur }: { erreur: ErreurApi }) {
  return (
    <Etat role="alert" titre={TITRES_ERREUR[erreur.genre] ?? "Le catalogue est indisponible"}>
      {/* L'erreur s'annonce par role="alert" : la zone d'annonce se vide. */}
      <Annoncer texte="" />
      <p className="mt-3 text-muted-foreground">{erreur.messageUtilisateur}</p>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        {erreur.reessayable ? (
          <BoutonReessayer />
        ) : (
          <Link href="/" className={classeLienSortie}>
            Revenir au catalogue
          </Link>
        )}
      </div>
      <p className="mt-6 text-sm text-muted-foreground">
        <span className="capitales mr-2">Référence</span>
        <span className="tabular-nums text-foreground select-all">{erreur.requestId}</span>
        <span className="mt-1 block">Donnez-la si le problème persiste.</span>
      </p>
    </Etat>
  );
}
