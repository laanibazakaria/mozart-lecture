import { Reference } from "@/components/etat";
import type { ErreurApi } from "@/lib/api/erreur-api";
import type { Requete, Resultat as ResultatApi } from "@/lib/api/types";
import { paragraphes } from "@/lib/lecture";
import type { Resultat } from "@/lib/livre-charge";
import { composerSelonLangue, typographier } from "@/lib/typographie";

// Sous une entrée du registre (section 14 de la charte) : le résumé, composé comme un texte
// de lecture ; le lecteur audio natif, cadré sur la feuille ; ou la raison d'un échec.

/** Le résumé : Newsreader, encre de lecture, 35 rem au plus, dans la langue du livre. */
function Resume({ texte, langue }: { texte: string; langue: string }) {
  const blocs = paragraphes(texte);
  if (blocs.length === 0) {
    return <p className="demande-note">Le résumé de ce chapitre est vide.</p>;
  }
  return (
    <div lang={langue} className="demande-resume">
      {blocs.map((bloc, i) => (
        <p key={i}>{composerSelonLangue(bloc, langue)}</p>
      ))}
    </div>
  );
}

/**
 * Le lecteur natif <audio controls>, qui lit /medias/{mediaId} (le relais de la passerelle,
 * avec Range : l'avance et le retour passent par des réponses 206). preload="metadata" : la
 * durée s'affiche et l'on peut avancer avant la lecture.
 */
function LecteurAudio({ mediaId, idRequete, chapitre }: { mediaId: string; idRequete: string; chapitre: number }) {
  const idEtiquette = `etiquette-audio-${idRequete}`;
  const adresse = `/medias/${mediaId}`;
  return (
    <div className="demande-audio">
      <p id={idEtiquette} className="demande-audio-etiquette">
        Écouter le chapitre {chapitre}
      </p>
      <audio controls preload="metadata" src={adresse} aria-labelledby={idEtiquette}>
        <a href={adresse}>Télécharger la version audio du chapitre {chapitre}</a>
      </audio>
    </div>
  );
}

/** Le résultat n'a pas pu être lu : la demande reste terminée, le registre tient. */
function ResultatIndisponible({ erreur }: { erreur: ErreurApi }) {
  return (
    <div className="demande-note">
      <p>
        {erreur.genre === "introuvable"
          ? "Le résultat de cette demande est introuvable."
          : "Le résultat est indisponible pour le moment. La page le relira au prochain affichage."}
      </p>
      {erreur.reessayable && <Reference requestId={erreur.requestId} />}
    </div>
  );
}

type Props = {
  requete: Requete;
  resultat: Resultat<ResultatApi> | undefined;
  langue: string;
};

export function ResultatDemande({ requete, resultat, langue }: Props) {
  if (requete.statut === "echec") {
    return (
      <p className="demande-echec">
        <span className="demande-echec-raison">{typographier("Raison :")}</span>{" "}
        {requete.erreur ? typographier(requete.erreur) : "La demande n’a pas abouti."}
      </p>
    );
  }
  if (requete.statut !== "termine" || !resultat) return null;
  if (!resultat.ok) return <ResultatIndisponible erreur={resultat.erreur} />;
  const { donnees } = resultat;
  if (donnees.type === "RESUME" && donnees.texte !== undefined) {
    return <Resume texte={donnees.texte} langue={langue} />;
  }
  if (donnees.type === "AUDIO" && donnees.mediaId !== undefined) {
    return <LecteurAudio mediaId={donnees.mediaId} idRequete={requete.id} chapitre={requete.chapitre} />;
  }
  return null;
}
