"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { ChevronDownIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Utilisateur } from "@/lib/api/types";
import { cn } from "@/lib/utils";

// Menu de l'utilisateur connecté (charte, section 13) : le DropdownMenu Radix de
// components/ui, composé, jamais réécrit. Radix fournit l'ouverture au clavier (Entrée,
// Espace, flèche bas), les flèches, Échap et le focus rendu au déclencheur.
// « Se déconnecter » est un bouton qui soumet le formulaire de déconnexion de l'en-tête
// (attribut form) : ce formulaire vit hors du portail du menu, il reste monté quand le menu
// se ferme. Jamais un lien : le préchargement de Next.js déconnecterait l'utilisateur.

/** Identifiant du formulaire de déconnexion, rendu par l'en-tête (components/en-tete.tsx). */
export const ID_FORMULAIRE_DECONNEXION = "formulaire-deconnexion";

// Le panneau pend sous le double filet de l'en-tête, comme le signet, sans le recouvrir :
// écart entre le bas du déclencheur et le bas du filet, mesuré (sous 640 px, la navigation
// est sur une seconde ligne, juste au-dessus du filet).
const ECART_FILET_MOBILE = 12;
const ECART_FILET_LARGE = 24;
const LARGE = "(min-width: 640px)";

function useEcranLarge(): boolean {
  return useSyncExternalStore(
    (rappel) => {
      const requete = window.matchMedia(LARGE);
      requete.addEventListener("change", rappel);
      return () => requete.removeEventListener("change", rappel);
    },
    () => window.matchMedia(LARGE).matches,
    () => true,
  );
}

const dansChemin = (chemin: string, prefixe: string) =>
  chemin === prefixe || chemin.startsWith(`${prefixe}/`);

/** Élément du menu : 44 px, 15 px, encre ; survol et focus sur l'accent. */
const classeElement =
  "relative h-11 rounded-sm px-3 text-[0.9375rem] text-foreground focus:bg-accent focus:text-foreground";
/** Page courante : le repère de la charte (encre, graisse, trait orange), pas la couleur seule. */
const classeCourant =
  "font-semibold before:absolute before:inset-y-2.5 before:left-0 before:w-0.5 before:rounded-full before:bg-mise-en-avant";

type LienMenuProps = { href: string; section: string; chemin: string; children: string };

function LienMenu({ href, section, chemin, children }: LienMenuProps) {
  const courant = dansChemin(chemin, section);
  return (
    <DropdownMenuItem asChild className={cn(classeElement, courant && classeCourant)}>
      <Link href={href} aria-current={courant ? "page" : undefined}>
        {children}
      </Link>
    </DropdownMenuItem>
  );
}

export function MenuUtilisateur({ utilisateur }: { utilisateur: Utilisateur }) {
  const chemin = usePathname();
  const large = useEcranLarge();
  const enseignant = utilisateur.role === "enseignant";
  // « Mes demandes » et l'espace enseignant sont la section du menu : le déclencheur y porte
  // le repère de la section courante, comme « Catalogue » sur une fiche.
  const section = dansChemin(chemin, "/demandes") || (enseignant && dansChemin(chemin, "/enseignant"));

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-current={section ? "true" : undefined}
        className={cn(
          "group relative inline-flex h-11 max-w-[11rem] items-center gap-1 rounded-sm text-[0.9375rem] sm:h-10 sm:max-w-[14rem] sm:px-3",
          "text-muted-foreground transition-colors hover:text-foreground data-[state=open]:text-foreground",
          "after:absolute after:inset-x-0 after:bottom-1.5 after:h-0.5 after:bg-mise-en-avant after:opacity-0 after:transition-opacity sm:after:inset-x-3 sm:after:bottom-1",
          section && "font-semibold text-foreground after:opacity-100",
        )}
      >
        <span className="sr-only">Compte : </span>
        <span className="truncate">{utilisateur.nom}</span>
        <ChevronDownIcon
          aria-hidden="true"
          className="size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={large ? ECART_FILET_LARGE : ECART_FILET_MOBILE}
        // Dès 640 px, le déclencheur déborde de 12 px dans la marge (px-3, -mr-3) : le panneau
        // s'aligne sur la marge droite du contenu, comme la navigation.
        alignOffset={large ? 12 : 0}
        collisionPadding={16}
        className="menu-utilisateur"
      >
        <DropdownMenuLabel className="px-3 pt-3 pb-2.5 font-normal">
          <span className="block truncate font-serif text-lg leading-snug text-foreground">
            {utilisateur.nom}
          </span>
          <span className="block truncate text-sm text-muted-foreground">{utilisateur.email}</span>
          {enseignant && <span className="capitales mt-1.5 block text-muted-foreground">Enseignant</span>}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="mx-0 my-1" />
        <LienMenu href="/demandes" section="/demandes" chemin={chemin}>
          Mes demandes
        </LienMenu>
        {enseignant && (
          <LienMenu href="/enseignant/livres" section="/enseignant" chemin={chemin}>
            Espace enseignant
          </LienMenu>
        )}
        <DropdownMenuSeparator className="mx-0 my-1" />
        <DropdownMenuItem asChild className={classeElement}>
          <button type="submit" form={ID_FORMULAIRE_DECONNEXION} className="w-full text-left">
            Se déconnecter
          </button>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
