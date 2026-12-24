import { PageSession } from "@/components/session/page-session";
import { BoutonSquelette, ChampSquelette, TexteVoile, ZoneChargement } from "@/components/squelette";
import { LONGUEUR_MIN_MOT_DE_PASSE } from "@/lib/session/formulaires";
import { typographier } from "@/lib/typographie";

// Chargement de /connexion et de /inscription (loading.tsx, F6) : la page de garde
// elle-même (PageSession), son vrai titre, la phrase voilée (elle dépend de `suivant`), les
// champs à leur taille avec leurs libellés et leurs aides, le bouton et la sortie voilée.

export function SqueletteConnexion() {
  return (
    <PageSession
      titre="Se connecter"
      phrase={<TexteVoile>Connectez-vous pour lire le texte des chapitres.</TexteVoile>}
      sortie={<TexteVoile>{typographier("Pas encore de compte ? Créer un compte")}</TexteVoile>}
    >
      <ZoneChargement annonce="Chargement du formulaire de connexion…">
        <ChampSquelette libelle="Adresse électronique" />
        <ChampSquelette libelle="Mot de passe" />
        <BoutonSquelette libelle="Se connecter" />
      </ZoneChargement>
    </PageSession>
  );
}

export function SqueletteInscription() {
  return (
    <PageSession
      titre="Créer un compte"
      phrase={<TexteVoile>Un compte suffit pour lire le texte des chapitres.</TexteVoile>}
      sortie={<TexteVoile>{typographier("Déjà un compte ? Se connecter")}</TexteVoile>}
    >
      <ZoneChargement annonce="Chargement du formulaire d’inscription…">
        <ChampSquelette libelle="Nom" aide="Il s’affichera dans la navigation du site." />
        <ChampSquelette libelle="Adresse électronique" />
        <ChampSquelette libelle="Mot de passe" aide={`${LONGUEUR_MIN_MOT_DE_PASSE} caractères au moins.`} />
        <BoutonSquelette libelle="Créer mon compte" />
      </ZoneChargement>
    </PageSession>
  );
}
