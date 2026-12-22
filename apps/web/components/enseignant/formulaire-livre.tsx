"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Champ } from "@/components/session/champ";
import { BlocErreur, BoutonEnvoi, useFocusApresEnvoi } from "@/components/session/elements";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { creerFiche } from "@/lib/enseignant/actions";
import {
  ADRESSE_ESPACE_ENSEIGNANT,
  ETAT_INITIAL_LIVRE,
  LANGUE_PAR_DEFAUT,
  ORDRE_CHAMPS_LIVRE,
} from "@/lib/enseignant/formulaire-livre";
import { adresseConnexion } from "@/lib/session/suivant";
import { cn } from "@/lib/utils";

// Création de la fiche d'un livre (F5, sections 13 et 15 de la charte). Les champs du
// contrat seulement ; la validation du serveur, dans le ton du site (noValidate), avec le
// focus sur le premier champ en erreur ; les valeurs saisies sont remises après une erreur.

const ID_CHAMP = (champ: string) => `livre-${champ}`;

export function FormulaireLivre() {
  const [etat, action, enCours] = useActionState(creerFiche, ETAT_INITIAL_LIVRE);
  const enErreur = ORDRE_CHAMPS_LIVRE.filter((champ) => etat.erreurs[champ]).map(ID_CHAMP);
  useFocusApresEnvoi(etat.envoi, enErreur, etat.erreur !== null);
  const valeur = (champ: (typeof ORDRE_CHAMPS_LIVRE)[number]) => etat.valeurs[champ];

  return (
    <form action={action} noValidate aria-labelledby="titre-page">
      {etat.erreur && (
        <BlocErreur erreur={etat.erreur}>
          {etat.connexion && (
            <p className="mt-3">
              <Link
                href={adresseConnexion(ADRESSE_ESPACE_ENSEIGNANT)}
                className="text-[0.9375rem] font-medium text-foreground underline decoration-muted-foreground underline-offset-4 hover:decoration-foreground"
              >
                Se connecter
              </Link>
            </p>
          )}
        </BlocErreur>
      )}
      <Champ
        id={ID_CHAMP("titre")}
        nom="titre"
        libelle="Titre"
        type="text"
        autoComplete="off"
        required
        valeur={valeur("titre")}
        erreur={etat.erreurs.titre}
        key={`titre-${etat.envoi}`}
      />
      <Champ
        id={ID_CHAMP("auteur")}
        nom="auteur"
        libelle="Auteur"
        type="text"
        autoComplete="off"
        required
        valeur={valeur("auteur")}
        erreur={etat.erreurs.auteur}
        key={`auteur-${etat.envoi}`}
      />
      <div className="champs-paire">
        <Champ
          id={ID_CHAMP("annee")}
          nom="annee"
          libelle="Année"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          aide="Facultative. En chiffres, par exemple 1862."
          valeur={valeur("annee")}
          erreur={etat.erreurs.annee}
          key={`annee-${etat.envoi}`}
        />
        <Champ
          id={ID_CHAMP("langue")}
          nom="langue"
          libelle="Langue"
          type="text"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          required
          aide="Code à deux lettres, par exemple fr ou en."
          valeur={valeur("langue") ?? LANGUE_PAR_DEFAUT}
          erreur={etat.erreurs.langue}
          key={`langue-${etat.envoi}`}
        />
      </div>
      <ChampResume valeur={valeur("resume")} erreur={etat.erreurs.resume} key={`resume-${etat.envoi}`} />
      <BoutonEnvoi enCours={enCours} libelle="Créer la fiche" libelleEnCours="Création de la fiche…" />
    </form>
  );
}

/**
 * Résumé, facultatif : une zone de texte, avec les règles d'un champ (libellé visible,
 * feuille, bord --input, rayon de contrôle, 16 px) ; le Textarea de shadcn, composé.
 */
function ChampResume({ valeur, erreur }: { valeur?: string; erreur?: string }) {
  const id = ID_CHAMP("resume");
  const decrit = erreur ? `${id}-erreur` : `${id}-aide`;
  return (
    <div className="champ">
      <Label htmlFor={id} className="mb-2 text-[0.9375rem] leading-snug font-medium text-foreground">
        Résumé
      </Label>
      <Textarea
        id={id}
        name="resume"
        rows={6}
        defaultValue={valeur}
        aria-invalid={erreur ? true : undefined}
        aria-describedby={decrit}
        className={cn(
          "min-h-36 resize-y rounded-md bg-card px-3 py-2.5 text-base leading-relaxed md:text-base dark:bg-card",
          "aria-invalid:border-destructive aria-invalid:ring-0 dark:aria-invalid:border-destructive",
          "focus-visible:ring-0",
        )}
      />
      {erreur ? (
        <p id={`${id}-erreur`} className="champ-erreur">
          {erreur}
        </p>
      ) : (
        <p id={`${id}-aide`} className="champ-aide">
          Facultatif. Il paraîtra sur la fiche publique du livre.
        </p>
      )}
    </div>
  );
}
