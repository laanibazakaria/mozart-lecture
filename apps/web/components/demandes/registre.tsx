import { Suspense } from "react";
import Link from "next/link";
import { BadgeStatut } from "@/components/demandes/badge-statut";
import { AttenteResultat, EchecDemande, ResultatDemande } from "@/components/demandes/resultat-demande";
import type { Livre, Requete, Resultat as ResultatRequete } from "@/lib/api/types";
import { dateDemande, LIBELLES_TYPE } from "@/lib/demandes/statut";
import { adresseChapitre } from "@/lib/lecture";
import type { Resultat } from "@/lib/livre-charge";
import { composerSelonLangue } from "@/lib/typographie";

// Le registre des demandes (section 14 de la charte) : une liste ordonnée, plus récente
// d'abord, ouverte par le filet d'encre des états ; une entrée par demande, séparée par un
// filet fin. Ni carte, ni ombre, ni compteur : un registre, pas un tableau de bord.
// Sous l'entrée : le résumé, le lecteur audio ou la raison de l'échec (lot 2).

/** Identifiant du titre d'une entrée : cible du focus pour la demande envoyée. */
export const idTitreDemande = (id: string) => `titre-demande-${id}`;

type Props = {
  requetes: Requete[];
  /** Livre de chaque demande, par identifiant en minuscules ; lu une fois par livre. */
  livres: ReadonlyMap<string, Resultat<Livre>>;
  /** Résultat de chaque demande terminée, par identifiant de demande, encore à attendre. */
  resultats: ReadonlyMap<string, Promise<Resultat<ResultatRequete>>>;
  nouvelle: string | null;
};

function TitreLivre({ livreId, livre }: { livreId: string; livre: Resultat<Livre> | undefined }) {
  if (livre?.ok) {
    const { titre, langue } = livre.donnees;
    return (
      <Link href={`/livres/${livreId}`} lang={langue} className="demande-livre">
        {composerSelonLangue(titre, langue)}
      </Link>
    );
  }
  // Livre inconnu (404, ou identifiant mal formé, jamais lu) : la demande reste, sans lien.
  // Panne : le lien vers la fiche reste.
  if (!livre || livre.erreur.genre === "introuvable") {
    return <span className="demande-livre-absent">Livre introuvable</span>;
  }
  return (
    <Link href={`/livres/${livreId}`} className="demande-livre-absent underline-offset-4 hover:underline">
      Titre indisponible
    </Link>
  );
}

type EntreeProps = {
  requete: Requete;
  livre: Resultat<Livre> | undefined;
  resultat: Promise<Resultat<ResultatRequete>> | undefined;
  envoyee: boolean;
};

function Entree({ requete, livre, resultat, envoyee }: EntreeProps) {
  const date = dateDemande(requete.creeLe);
  return (
    <li className="demande" aria-current={envoyee ? "true" : undefined}>
      <p className="demande-date capitales">
        {date && (
          <time dateTime={requete.creeLe}>
            {date.jour}
            <span aria-hidden="true"> · </span>
            <span className="sr-only">, </span>
            <span className="normal-case">{date.heure}</span>
          </time>
        )}
        {envoyee && <span className="demande-envoyee">Demande envoyée</span>}
      </p>
      <div className="demande-corps">
        <h2 id={idTitreDemande(requete.id)} tabIndex={-1} className="demande-titre">
          <TitreLivre livreId={requete.livreId} livre={livre} />
          <span className="demande-objet">
            <Link href={adresseChapitre(requete.livreId, requete.chapitre)} className="demande-chapitre">
              Chapitre {requete.chapitre}
            </Link>
            <span aria-hidden="true" className="mx-2">·</span>
            <span className="sr-only">, </span>
            {LIBELLES_TYPE[requete.type]}
          </span>
        </h2>
      </div>
      <div className="demande-statut">
        <BadgeStatut statut={requete.statut} />
      </div>
      <div className="demande-resultat">
        {requete.statut === "echec" && <EchecDemande erreur={requete.erreur} />}
        {requete.statut === "termine" && resultat && (
          // Un Suspense par entrée : le badge et le reste du registre n'attendent pas ce
          // résultat ; il arrive à sa place, entrée par entrée.
          <Suspense fallback={<AttenteResultat type={requete.type} />}>
            <ResultatDemande requete={requete} resultat={resultat} langue={livre?.ok ? livre.donnees.langue : "fr"} />
          </Suspense>
        )}
      </div>
    </li>
  );
}

export function Registre({ requetes, livres, resultats, nouvelle }: Props) {
  return (
    <ol className="registre" aria-label="Mes demandes, de la plus récente à la plus ancienne">
      {requetes.map((requete) => (
        <Entree
          key={requete.id}
          requete={requete}
          livre={livres.get(requete.livreId.toLowerCase())}
          resultat={resultats.get(requete.id)}
          envoyee={nouvelle !== null && requete.id.toLowerCase() === nouvelle}
        />
      ))}
    </ol>
  );
}
