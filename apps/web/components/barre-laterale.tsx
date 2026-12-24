import { BookOpenIcon, GraduationCapIcon, ListChecksIcon, LogInIcon, LogOutIcon, UserPlusIcon } from "lucide-react";
import { LienNavigation } from "@/components/lien-navigation";
import { Marque } from "@/components/marque";
import { utilisateurCourant } from "@/lib/api/client";
import { entreesMenu, SECTION_CATALOGUE } from "@/lib/navigation";
import { seDeconnecter } from "@/lib/session/actions";

// Barre latérale commune (direction Atelier) : la marque, la navigation, puis le compte.
// Dès 1 024 px, une colonne pétrole de 240 px, collée au bord gauche et haute de l'écran ;
// en dessous, un bandeau en haut de page : la marque, puis les liens sur une ligne qui
// passe à la ligne au besoin (rien n'est caché derrière un bouton).
// Avec une session confirmée par /auth/moi (une fois par requête, sans décoder le jeton),
// les liens du compte s'ajoutent ; jeton refusé ou passerelle en panne : utilisateurCourant()
// rend null, et la barre reste celle d'un visiteur, sans casser la page.
export async function BarreLaterale() {
  const utilisateur = await utilisateurCourant();

  return (
    <aside className="bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col">
      <div className="flex h-16 items-center px-4 lg:h-auto lg:px-7 lg:pt-8 lg:pb-8">
        <Marque className="-my-3 py-3 focus-visible:outline-sidebar-ring" />
      </div>

      <nav aria-label="Navigation principale" className="px-2 pb-2 lg:flex-1 lg:px-4 lg:pb-0">
        <ul className="flex flex-wrap gap-1 lg:flex-col">
          <li>
            <LienNavigation href="/" section={SECTION_CATALOGUE} icone={<BookOpenIcon />}>
              Catalogue
            </LienNavigation>
          </li>
          {utilisateur ? (
            entreesMenu(utilisateur.role).map((entree) => (
              <li key={entree.href}>
                <LienNavigation
                  href={entree.href}
                  section={[entree.section]}
                  icone={entree.section === "/enseignant" ? <GraduationCapIcon /> : <ListChecksIcon />}
                >
                  {entree.libelle}
                </LienNavigation>
              </li>
            ))
          ) : (
            <>
              <li>
                <LienNavigation href="/connexion" icone={<LogInIcon />}>
                  Connexion
                </LienNavigation>
              </li>
              <li>
                <LienNavigation href="/inscription" icone={<UserPlusIcon />}>
                  Inscription
                </LienNavigation>
              </li>
            </>
          )}
        </ul>
      </nav>

      {utilisateur && (
        <div className="flex items-center gap-3 border-t border-sidebar-border px-4 py-3 lg:mx-4 lg:px-0 lg:py-4">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sidebar-accent font-heading text-sm font-semibold text-sidebar-accent-foreground"
          >
            {initiales(utilisateur.nom)}
          </span>
          <div className="min-w-0 flex-1 text-sm leading-tight">
            <p className="truncate font-medium">{utilisateur.nom}</p>
            <p className="truncate opacity-85">
              {utilisateur.role === "enseignant" ? "Enseignant" : "Étudiant"}
            </p>
          </div>
          {/* Un bouton de formulaire, jamais un lien : le préchargement déconnecterait. */}
          <form action={seDeconnecter}>
            <button
              type="submit"
              className="flex size-11 items-center justify-center rounded-lg transition-colors hover:bg-white/10 focus-visible:outline-sidebar-ring"
            >
              <LogOutIcon aria-hidden="true" className="size-[1.125rem]" />
              <span className="sr-only">Se déconnecter</span>
            </button>
          </form>
        </div>
      )}
    </aside>
  );
}

/** Deux initiales au plus, pour la pastille du compte (décorative). */
function initiales(nom: string): string {
  return nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((mot) => mot.charAt(0).toUpperCase())
    .join("");
}
