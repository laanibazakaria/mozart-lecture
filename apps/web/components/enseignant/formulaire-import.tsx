"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, type DragEvent } from "react";
import { BadgeStatut } from "@/components/demandes/badge-statut";
import { ID_RAPPEL_FORMAT } from "@/components/enseignant/rappel-format";
import { useRafraichissementPeriodique } from "@/components/rafraichissement-periodique";
import { BlocErreur, BoutonEnvoi, useFocusApresEnvoi } from "@/components/session/elements";
import { buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { StatutLivre } from "@/lib/api/types";
import { importerTexte } from "@/lib/enseignant/actions-import";
import { formaterTaille, verifierFichier } from "@/lib/enseignant/fichier";
import {
  DELAI_PUBLICATION_MS,
  ETAT_INITIAL_IMPORT,
  etatPublication,
  formaterChapitres,
  type ImportRecu,
} from "@/lib/enseignant/formulaire-import";
import { formaterMots } from "@/lib/livre";
import { adresseConnexion } from "@/lib/session/suivant";
import { typographier } from "@/lib/typographie";
import { cn } from "@/lib/utils";

// Import du texte d'un livre (F5, section 15 de la charte).
// - Le champ est un vrai <input type="file"> (accept=".txt,text/plain"), atteint au clavier ;
//   son nom accessible reprend le libellé et le texte du bouton visible, « Fichier texte,
//   Choisir un fichier » (WCAG 2.5.3, le nom contient ce qui est écrit) ;
//   il est masqué à la vue, mais pas aux lecteurs d'écran, et la zone de dépôt est son
//   <label> : un clic l'ouvre, le glisser-déposer le remplit (un plus, jamais le seul chemin).
// - Le fichier est vérifié dans le navigateur, au choix et à l'envoi (rien ne part s'il est
//   refusé), puis de nouveau dans la Server Action.
// - Après la réponse 202, la page est rafraîchie toutes les 2 s (le mécanisme de F4) jusqu'à
//   ce que la fiche soit publiée, 60 s au plus ; la zone role="status" annonce chaque étape.

const ID = "fichier";

type Props = {
  livreId: string;
  /** La fiche telle que le serveur vient de la lire (relue à chaque rafraîchissement). */
  statut: StatutLivre;
  majLe: string;
  nbChapitres: number;
};

export function FormulaireImport({ livreId, statut, majLe, nbChapitres }: Props) {
  const [etat, action, enCours] = useActionState(importerTexte, ETAT_INITIAL_IMPORT);
  const entree = useRef<HTMLInputElement>(null);

  // Le fichier choisi et l'erreur trouvée dans le navigateur.
  const [choix, setChoix] = useState<{ nom: string; taille: number } | null>(null);
  const [erreurLocale, setErreurLocale] = useState<string | null>(null);
  const [survol, setSurvol] = useState(false);
  // L'erreur du serveur s'efface dès qu'un autre fichier est choisi.
  const [serveurMasque, setServeurMasque] = useState(false);
  const [envoiVu, setEnvoiVu] = useState(etat.envoi);
  if (envoiVu !== etat.envoi) {
    setEnvoiVu(etat.envoi);
    setServeurMasque(false);
    setErreurLocale(null);
    if (etat.importe) setChoix(null);
  }
  const erreurFichier = erreurLocale ?? (serveurMasque ? null : etat.erreurFichier);

  useFocusApresEnvoi(etat.envoi, etat.erreurFichier ? [ID] : [], etat.erreur !== null);

  const choisir = (fichier: File | null) => {
    setServeurMasque(true);
    setChoix(fichier ? { nom: fichier.name, taille: fichier.size } : null);
    setErreurLocale(fichier ? verifierFichier(fichier) : null);
  };

  const deposer = (evenement: DragEvent<HTMLLabelElement>) => {
    evenement.preventDefault();
    setSurvol(false);
    const fichier = evenement.dataTransfer.files[0];
    if (!fichier || !entree.current) return;
    const transfert = new DataTransfer();
    transfert.items.add(fichier);
    entree.current.files = transfert.files;
    choisir(fichier);
  };

  // Suivi de la publication du dernier import.
  const publication = useSuiviPublication(etat.envoi, etat.importe, { statut, majLe });
  const remplace = nbChapitres > 0;
  const idDescription = `${ID}-choix ${erreurFichier ? `${ID}-erreur` : `${ID}-aide`}`;

  return (
    <>
      <div role="status" className="avis-import-zone">
        {etat.importe && publication !== "aucune" && (
          <AvisPublication importe={etat.importe} publication={publication} livreId={livreId} />
        )}
      </div>

      {remplace && (
        <p className="avis-remplacement">
          {typographier(
            `Ce livre a déjà un texte : ${formaterChapitres(nbChapitres)}. Un nouvel import le remplacera entièrement.`,
          )}
        </p>
      )}

      <form
        action={action}
        noValidate
        aria-labelledby="titre-texte"
        onSubmit={(evenement) => {
          const fichier = entree.current?.files?.[0] ?? null;
          const erreur = verifierFichier(fichier);
          if (erreur) {
            // Refusé dans le navigateur : rien ne part.
            evenement.preventDefault();
            setServeurMasque(true);
            setErreurLocale(erreur);
            entree.current?.focus();
          }
        }}
      >
        {etat.erreur && (
          <BlocErreur erreur={etat.erreur}>
            {etat.connexion && (
              <p className="mt-3">
                <Link
                  href={adresseConnexion(`/enseignant/livres/${livreId}`)}
                  className="text-[0.9375rem] font-medium text-foreground underline decoration-muted-foreground underline-offset-4 hover:decoration-foreground"
                >
                  Se connecter
                </Link>
              </p>
            )}
          </BlocErreur>
        )}
        <input type="hidden" name="livreId" value={livreId} />
        <input type="hidden" name="statutAvant" value={statut} />
        <input type="hidden" name="majLeAvant" value={majLe} />

        <div className="champ">
          <Label id={`${ID}-libelle`} htmlFor={ID} className="mb-2 text-[0.9375rem] leading-snug font-medium text-foreground">
            Fichier texte
          </Label>
          <input
            ref={entree}
            id={ID}
            name="fichier"
            type="file"
            accept=".txt,text/plain"
            required
            aria-labelledby={`${ID}-libelle ${ID}-bouton`}
            aria-describedby={idDescription}
            aria-invalid={erreurFichier ? true : undefined}
            className="champ-fichier sr-only"
            onChange={(evenement) => choisir(evenement.currentTarget.files?.[0] ?? null)}
            key={etat.importe ? `importe-${etat.envoi}` : "champ"}
          />
          <label
            htmlFor={ID}
            className="zone-depot"
            data-survol={survol || undefined}
            onDragOver={(evenement) => {
              evenement.preventDefault();
              setSurvol(true);
            }}
            onDragLeave={() => setSurvol(false)}
            onDrop={deposer}
          >
            <span id={`${ID}-bouton`} className="bouton-fichier" aria-hidden="true">
              {choix ? "Choisir un autre fichier" : "Choisir un fichier"}
            </span>
            <span className="zone-depot-indication" aria-hidden="true">
              ou déposez-le ici
            </span>
          </label>
          <p id={`${ID}-choix`} className="champ-choix">
            {choix ? (
              <>
                <span className="font-medium text-foreground">{choix.nom}</span>
                <span className="text-muted-foreground"> · {formaterTaille(choix.taille)}</span>
              </>
            ) : (
              <span className="text-muted-foreground">Aucun fichier choisi.</span>
            )}
          </p>
          {erreurFichier ? (
            <p id={`${ID}-erreur`} className="champ-erreur">
              {typographier(erreurFichier)}
            </p>
          ) : (
            <p id={`${ID}-aide`} className="champ-aide">
              Un texte .txt en UTF-8, de 2&nbsp;Mo au plus.{" "}
              <a href={`#${ID_RAPPEL_FORMAT}`} className="text-foreground underline decoration-muted-foreground underline-offset-4 hover:decoration-foreground">
                Voir le format attendu
              </a>
            </p>
          )}
        </div>

        <BoutonEnvoi
          enCours={enCours}
          libelle={remplace ? "Remplacer le texte" : "Importer le texte"}
          libelleEnCours="Import en cours…"
        />
      </form>
    </>
  );
}

/**
 * Où en est la publication, d'après la fiche relue à chaque rafraîchissement. Rafraîchit la
 * page tant qu'elle est en cours ; au bout de DELAI_PUBLICATION_MS, s'arrête (« tarde »).
 */
function useSuiviPublication(
  envoi: number,
  importe: ImportRecu | null,
  livre: { statut: StatutLivre; majLe: string },
) {
  // L'import est daté ici, par l'horloge du navigateur, quand la réponse arrive (etat.envoi
  // change) : le serveur ne le date pas, les deux horloges ne se mélangent jamais.
  const debut = useRef(0);
  useEffect(() => {
    debut.current = Date.now();
  }, [envoi]);

  // Le temps écoulé, mesuré quand la minuterie se déclenche (pas de Date.now() au rendu).
  const [mesure, setMesure] = useState<{ envoi: number; ecouleMs: number } | null>(null);
  const enAttente = importe !== null && etatPublication(importe, livre, 0) === "en-cours";

  useEffect(() => {
    if (!enAttente) return;
    const reste = Math.max(0, debut.current + DELAI_PUBLICATION_MS - Date.now());
    const minuterie = window.setTimeout(
      () => setMesure({ envoi, ecouleMs: Date.now() - debut.current }),
      reste + 1,
    );
    return () => window.clearTimeout(minuterie);
  }, [envoi, enAttente]);

  const ecouleMs = mesure?.envoi === envoi ? mesure.ecouleMs : 0;
  const publication = etatPublication(importe, livre, ecouleMs);
  useRafraichissementPeriodique(publication === "en-cours", true);
  return publication;
}

function AvisPublication({
  importe,
  publication,
  livreId,
}: {
  importe: ImportRecu;
  publication: "en-cours" | "publiee" | "tarde";
  livreId: string;
}) {
  const recu = `Texte reçu : ${formaterChapitres(importe.nbChapitres)}, ${formaterMots(importe.nbMots)}.`;
  return (
    <div className="avis-import" data-publication={publication}>
      <p className="font-medium text-foreground">{typographier(recu)}</p>
      {publication === "en-cours" && (
        <>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <BadgeStatut statut="en_cours" />
            <span className="text-[0.9375rem]">Publication dans le catalogue…</span>
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {typographier(
              importe.statutAvant === "brouillon"
                ? "Cette page se met à jour seule. Si vous la rechargez, le livre restera affiché en brouillon jusqu'à sa publication."
                : "Cette page se met à jour seule. Si vous la rechargez, l'ancien texte restera affiché jusqu'à la publication du nouveau.",
            )}
          </p>
        </>
      )}
      {publication === "publiee" && (
        <>
          <p className="mt-2 text-[0.9375rem]">Le livre est disponible dans le catalogue.</p>
          <Link
            href={`/livres/${livreId}`}
            className={cn(buttonVariants(), "mt-4 h-11 rounded-md px-5 text-[0.9375rem]")}
          >
            Voir la fiche publique
          </Link>
        </>
      )}
      {publication === "tarde" && (
        <p className="mt-2 text-[0.9375rem] text-muted-foreground">
          La publication tarde. Rechargez la page dans un instant.
        </p>
      )}
    </div>
  );
}
