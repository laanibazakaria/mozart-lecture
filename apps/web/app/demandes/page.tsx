// Mes demandes : /demandes (F4). Réservée aux connectés : sans cookie, proxy.ts renvoie
// vers /connexion avant la page. La liste vient de GET /api/v1/requetes (50 au plus, plus
// récente d'abord) ; le titre de chaque livre, lu une fois par livre, en parallèle.
// Tant qu'une demande est en attente ou en cours, SuiviDemandes rafraîchit la page toutes
// les 2 s et annonce les changements de statut. `?nouvelle=<id>` désigne la demande qu'on
// vient d'envoyer : aria-current, repère d'encre, focus. Une demande terminée montre son
// résultat (GET /api/v1/resultats/{id}) : le résumé ou le lecteur audio ; un échec, sa raison.
import type { ReactNode } from "react";
import type { Metadata } from "next";
import { AucuneDemande, ConnexionRequiseDemandes, ErreurDemandes } from "@/components/demandes/etats";
import { idTitreDemande, Registre } from "@/components/demandes/registre";
import { SuiviDemandes } from "@/components/demandes/suivi-demandes";
import { chargerLivresDe, chargerRequetes, chargerResultatsDe } from "@/lib/demandes/charge";
import { aDesDemandesActives, lireNouvelle, objetDemande, type Suivi } from "@/lib/demandes/statut";
import { composerSelonLangue } from "@/lib/typographie";

export const metadata: Metadata = { title: "Mes demandes" };

function EnTeteDemandes() {
  return (
    <header className="max-w-2xl">
      <h1 className="text-[1.75rem] leading-tight tracking-[-0.015em] sm:text-[2rem]">Mes demandes</h1>
      <p className="mt-2 text-muted-foreground">
        Résumés et versions audio de vos chapitres, du plus récent au plus ancien.
      </p>
    </header>
  );
}

export default async function PageDemandes({ searchParams }: PageProps<"/demandes">) {
  const { nouvelle: brut } = await searchParams;
  const nouvelle = lireNouvelle(brut);
  const requetes = await chargerRequetes();

  let contenu: ReactNode;
  let suivis: Suivi[] = [];
  let actif = false;
  let cibleFocus: string | null = null;

  if (!requetes.ok) {
    contenu =
      requetes.erreur.genre === "non-connecte" ? (
        <ConnexionRequiseDemandes />
      ) : (
        <ErreurDemandes erreur={requetes.erreur} />
      );
  } else if (requetes.donnees.length === 0) {
    contenu = <AucuneDemande />;
  } else {
    const liste = requetes.donnees;
    // Résultats lancés d'abord, sans les attendre (chaque entrée attend le sien sous un
    // Suspense) ; ils sont relus à chaque rendu (`no-store`). Les livres, eux, sont attendus.
    const resultats = chargerResultatsDe(liste);
    const livres = await chargerLivresDe(liste);
    suivis = liste.map((r) => {
      const livre = livres.get(r.livreId.toLowerCase());
      const titre = livre?.ok ? composerSelonLangue(livre.donnees.titre, livre.donnees.langue) : null;
      return { id: r.id, statut: r.statut, objet: objetDemande(r.type, r.chapitre, titre) };
    });
    actif = aDesDemandesActives(liste);
    const envoyee = nouvelle ? liste.find((r) => r.id.toLowerCase() === nouvelle) : undefined;
    cibleFocus = envoyee ? idTitreDemande(envoyee.id) : null;
    contenu = <Registre requetes={liste} livres={livres} resultats={resultats} nouvelle={nouvelle} />;
  }

  return (
    <div className="page-demandes">
      <EnTeteDemandes />
      <SuiviDemandes actif={actif} suivis={suivis} cibleFocus={cibleFocus} />
      {contenu}
    </div>
  );
}
