"use client";

import Link from "next/link";
import { useActionState } from "react";
import { classeLienSortie } from "@/components/etat";
import { BlocErreur, BoutonEnvoi, useFocusApresEnvoi } from "@/components/session/elements";
import { Champ, ChampMotDePasse } from "@/components/session/champ";
import { sInscrire } from "@/lib/session/actions";
import {
  ETAT_INITIAL_INSCRIPTION,
  LONGUEUR_MIN_MOT_DE_PASSE,
  MESSAGES,
  type ChampInscription,
} from "@/lib/session/formulaires";
import { adresseConnexion } from "@/lib/session/suivant";

// Formulaire d'inscription. Le compte créé, l'action connecte aussitôt l'utilisateur et le
// mène à `suivant`. Une adresse déjà utilisée (409) s'annonce sous le champ, avec un lien
// vers la connexion qui garde `suivant`. Le mot de passe n'est jamais remis.
const ORDRE: readonly { champ: ChampInscription; id: string }[] = [
  { champ: "nom", id: "nom" },
  { champ: "email", id: "email" },
  { champ: "motDePasse", id: "mot-de-passe" },
];

export function FormulaireInscription({ suivant }: { suivant: string }) {
  const [etat, action, enCours] = useActionState(sInscrire, ETAT_INITIAL_INSCRIPTION);
  const enErreur = ORDRE.filter(({ champ }) => etat.erreurs[champ]).map(({ id }) => id);
  useFocusApresEnvoi(etat.envoi, enErreur, etat.erreur !== null);
  const connexion = adresseConnexion(suivant);

  return (
    <form action={action} noValidate aria-labelledby="titre-page">
      {etat.erreur && (
        <BlocErreur erreur={etat.erreur}>
          {etat.compteCree && (
            <p className="mt-2">
              <Link href={connexion} className={classeLienSortie}>
                Se connecter
              </Link>
            </p>
          )}
        </BlocErreur>
      )}
      <input type="hidden" name="suivant" value={suivant} />
      <Champ
        id="nom"
        nom="nom"
        libelle="Nom"
        type="text"
        autoComplete="name"
        required
        aide="Il s’affichera dans la navigation du site."
        valeur={etat.valeurs.nom}
        erreur={etat.erreurs.nom}
        key={`nom-${etat.envoi}`}
      />
      <Champ
        id="email"
        nom="email"
        libelle="Adresse électronique"
        type="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        valeur={etat.valeurs.email}
        erreur={etat.erreurs.email}
        suiteErreur={
          etat.erreurs.email === MESSAGES.emailPris ? (
            <>
              {" "}
              <Link href={connexion} className="text-foreground underline decoration-1 underline-offset-4 hover:decoration-2">
                Se connecter
              </Link>
            </>
          ) : null
        }
        key={`email-${etat.envoi}`}
      />
      <ChampMotDePasse
        id="mot-de-passe"
        nom="motDePasse"
        libelle="Mot de passe"
        autoComplete="new-password"
        required
        minLength={LONGUEUR_MIN_MOT_DE_PASSE}
        aide={`${LONGUEUR_MIN_MOT_DE_PASSE} caractères au moins.`}
        envoi={etat.envoi}
        erreur={etat.erreurs.motDePasse}
      />
      <BoutonEnvoi enCours={enCours} libelle="Créer mon compte" libelleEnCours="Création du compte…" />
    </form>
  );
}
