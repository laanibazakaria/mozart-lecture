import { LienNavigation } from "@/components/lien-navigation";
import { Marque, Signet } from "@/components/marque";
import { ID_FORMULAIRE_DECONNEXION, MenuUtilisateur } from "@/components/session/menu-utilisateur";
import { utilisateurCourant } from "@/lib/api/client";
import { seDeconnecter } from "@/lib/session/actions";

// En-tête commun, composé comme une page de titre : le nom, la navigation, puis un
// double filet d'où pend le signet orange.
// Sous 640 px, la navigation passe sur une seconde ligne plutôt que d'être comprimée :
// les marges latérales restent celles du contenu (16 px), même à 320 px.
/** Les fiches et le lecteur font partie du catalogue. */
const SECTION_CATALOGUE = ["/livres"] as const;
/** L'inscription fait partie de la section « Connexion ». */
const SECTION_CONNEXION = ["/inscription"] as const;

// Avec une session confirmée par /auth/moi (une fois par requête, sans décoder le jeton),
// « Connexion » cède la place au nom et à son menu. Jeton refusé ou passerelle en panne :
// utilisateurCourant() rend null et l'en-tête reste celui d'un visiteur, sans casser la page.
export async function EnTete() {
  const utilisateur = await utilisateurCourant();

  return (
    <header className="relative bg-background">
      <div className="relative mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:h-18 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <div className="flex h-14 items-center sm:h-auto">
            <Marque />
          </div>
          <nav aria-label="Navigation principale">
            <ul className="flex items-center gap-6 pb-1 sm:-mr-3 sm:gap-1 sm:pb-0">
              <li>
                <LienNavigation href="/" section={SECTION_CATALOGUE}>
                  Catalogue
                </LienNavigation>
              </li>
              <li>
                {utilisateur ? (
                  <MenuUtilisateur utilisateur={utilisateur} />
                ) : (
                  <LienNavigation href="/connexion" section={SECTION_CONNEXION}>
                    Connexion
                  </LienNavigation>
                )}
              </li>
            </ul>
          </nav>
        </div>
        {/* Formulaire de déconnexion, hors du portail du menu : il reste monté quand le menu
            se ferme. Le bouton « Se déconnecter » du menu le soumet (attribut form). */}
        {utilisateur && <form id={ID_FORMULAIRE_DECONNEXION} action={seDeconnecter} hidden />}
        <Signet className="absolute top-full left-[1.375rem] z-10 sm:left-[1.875rem] lg:left-[2.375rem]" />
      </div>
      {/* Double filet : un trait d'encre, puis un trait fin. */}
      <div aria-hidden="true">
        <div className="border-t-2 border-foreground/85 dark:border-foreground/60" />
        <div className="mt-[3px] border-t border-foreground/25 dark:border-foreground/20" />
      </div>
    </header>
  );
}
