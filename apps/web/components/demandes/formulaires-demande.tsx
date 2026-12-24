"use client";

import { useActionState } from "react";
import Link from "next/link";
import { FileTextIcon, HeadphonesIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BlocErreur, useFocusApresEnvoi } from "@/components/session/elements";
import type { TypeRequete } from "@/lib/api/types";
import { demander } from "@/lib/demandes/actions";
import { ETAT_INITIAL_DEMANDE, type EtatDemande } from "@/lib/demandes/formulaire";
import { adresseConnexion } from "@/lib/session/suivant";
import { cn } from "@/lib/utils";

// Les deux demandes d'un chapitre, sous son ouverture (section 14 de la charte) : deux
// formulaires, chacun avec sa propre clé d'idempotence, créée par le serveur au rendu. Une clé
// commune ferait renvoyer la demande de résumé à qui demande ensuite l'audio.

const LIBELLES: Readonly<Record<TypeRequete, string>> = {
  RESUME: "Résumer ce chapitre",
  AUDIO: "Écouter ce chapitre",
};

/** Icône de chaque demande (décorative : le libellé dit tout). */
const ICONES: Readonly<Record<TypeRequete, typeof FileTextIcon>> = {
  RESUME: FileTextIcon,
  AUDIO: HeadphonesIcon,
};

const ENVOI_EN_COURS = "Envoi de la demande…";

type Props = {
  livreId: string;
  numero: number;
  /** Adresse du chapitre, pour revenir ici après une nouvelle connexion. */
  adresse: string;
  cles: Readonly<Record<TypeRequete, string>>;
};

type FormulaireProps = {
  type: TypeRequete;
  livreId: string;
  numero: number;
  cle: string;
  action: (donnees: FormData) => void;
  /** Une demande part (celle-ci ou l'autre) : un nouveau clic est ignoré. */
  occupe: boolean;
  enCours: boolean;
};

function Formulaire({ type, livreId, numero, cle, action, occupe, enCours }: FormulaireProps) {
  const Icone = ICONES[type];
  return (
    <form action={action}>
      <input type="hidden" name="livreId" value={livreId} />
      <input type="hidden" name="chapitre" value={numero} />
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="cle" value={cle} />
      <Button
        type="submit"
        variant="outline"
        aria-disabled={occupe || undefined}
        onClick={(evenement) => {
          if (occupe) evenement.preventDefault();
        }}
        className={cn("bouton-demande", occupe && "cursor-progress")}
      >
        <Icone aria-hidden="true" className="size-4" />
        {enCours ? ENVOI_EN_COURS : LIBELLES[type]}
      </Button>
    </form>
  );
}

/** L'état le plus récent des deux formulaires : celui dont l'erreur s'affiche. */
function dernier(a: EtatDemande, b: EtatDemande): EtatDemande {
  return (b.instant ?? 0) > (a.instant ?? 0) ? b : a;
}

export function FormulairesDemande({ livreId, numero, adresse, cles }: Props) {
  const [etatResume, actionResume, envoiResume] = useActionState(demander, ETAT_INITIAL_DEMANDE);
  const [etatAudio, actionAudio, envoiAudio] = useActionState(demander, ETAT_INITIAL_DEMANDE);
  const occupe = envoiResume || envoiAudio;
  const etat = dernier(etatResume, etatAudio);

  useFocusApresEnvoi(etatResume.envoi + etatAudio.envoi, [], etat.erreur !== null);

  return (
    <div lang="fr" className="lecteur-demandes">
      <div className="lecteur-demandes-boutons">
        <Formulaire
          type="RESUME"
          livreId={livreId}
          numero={numero}
          cle={cles.RESUME}
          action={actionResume}
          occupe={occupe}
          enCours={envoiResume}
        />
        <Formulaire
          type="AUDIO"
          livreId={livreId}
          numero={numero}
          cle={cles.AUDIO}
          action={actionAudio}
          occupe={occupe}
          enCours={envoiAudio}
        />
      </div>
      <span role="status" className="sr-only">
        {occupe ? ENVOI_EN_COURS : ""}
      </span>
      {etat.erreur && !occupe && (
        <div className="lecteur-demandes-erreur">
          <BlocErreur erreur={etat.erreur}>
            {etat.connexion && (
              <p className="mt-3">
                <Link
                  href={adresseConnexion(adresse)}
                  className="text-[0.9375rem] font-medium text-foreground underline decoration-muted-foreground underline-offset-4 hover:decoration-foreground"
                >
                  Se connecter
                </Link>
              </p>
            )}
          </BlocErreur>
        </div>
      )}
    </div>
  );
}
