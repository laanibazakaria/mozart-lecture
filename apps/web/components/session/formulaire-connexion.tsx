"use client";

import { useActionState } from "react";
import { BlocErreur, BoutonEnvoi, useFocusApresEnvoi } from "@/components/session/elements";
import { Champ, ChampMotDePasse } from "@/components/session/champ";
import { seConnecter } from "@/lib/session/actions";
import { ETAT_INITIAL_CONNEXION, type ChampConnexion } from "@/lib/session/formulaires";

// Formulaire de connexion. Un échec ne dit jamais lequel des deux identifiants est faux :
// l'erreur s'affiche en tête, sans marquer de champ. Le mot de passe n'est jamais remis.
const ORDRE: readonly { champ: ChampConnexion; id: string }[] = [
  { champ: "email", id: "email" },
  { champ: "motDePasse", id: "mot-de-passe" },
];

export function FormulaireConnexion({ suivant }: { suivant: string }) {
  const [etat, action, enCours] = useActionState(seConnecter, ETAT_INITIAL_CONNEXION);
  const enErreur = ORDRE.filter(({ champ }) => etat.erreurs[champ]).map(({ id }) => id);
  useFocusApresEnvoi(etat.envoi, enErreur, etat.erreur !== null);

  return (
    <form action={action} noValidate aria-labelledby="titre-page">
      {etat.erreur && <BlocErreur erreur={etat.erreur} />}
      <input type="hidden" name="suivant" value={suivant} />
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
        key={`email-${etat.envoi}`}
      />
      <ChampMotDePasse
        id="mot-de-passe"
        nom="motDePasse"
        libelle="Mot de passe"
        autoComplete="current-password"
        required
        envoi={etat.envoi}
        erreur={etat.erreurs.motDePasse}
      />
      <BoutonEnvoi enCours={enCours} libelle="Se connecter" libelleEnCours="Connexion en cours…" />
    </form>
  );
}
