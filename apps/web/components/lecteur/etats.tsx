import Link from "next/link";
import { BoutonReessayer } from "@/components/catalogue/bouton-reessayer";
import { classeLienSortie, Etat, Reference } from "@/components/etat";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { ErreurApi, GenreErreur } from "@/lib/api/erreur-api";
import { adresseConnexion } from "@/lib/session/suivant";
import { cn } from "@/lib/utils";
import { SqueletteDemandes } from "@/components/demandes/demandes-chapitre";
import { Barre, VOILE, ZoneChargement } from "@/components/squelette";

// États du lecteur (section 12 de la charte). Ils sont en français, même dans un livre
// anglais : chacun porte lang="fr", car l'article du chapitre porte la langue du livre.
// Un livre ou un chapitre inconnu n'est pas un état : il mène à not-found.tsx (vrai 404).

/**
 * Connexion requise (401) : le texte est remplacé, l'ouverture du chapitre reste.
 * Sans cookie, proxy.ts renvoie vers /connexion avant la page ; cet état sert donc quand
 * le cookie existe mais que la passerelle refuse le jeton (expiré, clé renouvelée).
 */
export function ConnexionRequise({ livreId, adresse }: { livreId: string; adresse: string }) {
  return (
    <div lang="fr">
      <Etat className="mt-10 sm:mt-12" titre="Connectez-vous pour lire ce chapitre">
        <p className="mt-3 text-muted-foreground">
          Le texte des chapitres est réservé aux lecteurs connectés. La fiche du livre et sa
          table des matières restent ouvertes à tous.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link
            href={adresseConnexion(adresse)}
            className={cn(buttonVariants(), "h-11 rounded-md px-5 text-[0.9375rem]")}
          >
            Se connecter
          </Link>
          <Link href={`/livres/${livreId}`} className={classeLienSortie}>
            Revenir à la fiche
          </Link>
        </div>
      </Etat>
    </div>
  );
}

const TITRES_TEXTE: Partial<Record<GenreErreur, string>> = {
  // La table annonce le chapitre, mais son texte manque : distinct de la vraie page 404.
  introuvable: "Le texte de ce chapitre est indisponible",
  delai: "Le texte tarde à venir",
  injoignable: "Le texte est injoignable",
  "trop-de-requetes": "Le service des textes est très sollicité",
};

/** Le texte n'a pas pu être chargé ; l'ouverture du chapitre reste affichée. */
export function ErreurTexte({ erreur, livreId }: { erreur: ErreurApi; livreId: string }) {
  return (
    <div lang="fr">
      <Etat role="alert" className="mt-10 sm:mt-12" titre={TITRES_TEXTE[erreur.genre] ?? "Le texte est indisponible"}>
        <p className="mt-3 text-muted-foreground">
          {erreur.genre === "introuvable"
            ? "La table des matières annonce ce chapitre, mais son texte n’a pas été trouvé. Réessayez plus tard, ou revenez à la fiche."
            : erreur.messageUtilisateur}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
          {erreur.reessayable && <BoutonReessayer cible={["titre-etat", "titre-chapitre"]} />}
          <Link href={`/livres/${livreId}`} className={classeLienSortie}>
            Revenir à la fiche
          </Link>
        </div>
        <Reference reference={erreur.requestId} />
      </Etat>
    </div>
  );
}

const TITRES_PAGE: Partial<Record<GenreErreur, string>> = {
  delai: "Le livre tarde à répondre",
  injoignable: "Le livre est injoignable",
  passerelle: "Le service des livres rencontre un problème",
  "trop-de-requetes": "Le catalogue est très sollicité",
  "reponse-invalide": "Le livre a répondu de façon inattendue",
};

/** Le livre ou sa table n'ont pas pu être chargés : l'état tient lieu de page (h1). */
export function ErreurLecteur({ erreur }: { erreur: ErreurApi }) {
  return (
    <Etat role="alert" niveau="h1" className="mt-6 sm:mt-10" titre={TITRES_PAGE[erreur.genre] ?? "Ce chapitre est indisponible"}>
      <p className="mt-3 text-muted-foreground">{erreur.messageUtilisateur}</p>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        {erreur.reessayable && <BoutonReessayer cible={["titre-chapitre", "titre-etat"]} />}
        <Link href="/" className={classeLienSortie}>
          Revenir au catalogue
        </Link>
      </div>
      <Reference reference={erreur.requestId} />
    </Etat>
  );
}

// Longueurs des lignes du squelette : deux paragraphes, la dernière ligne de chacun courte.
const LIGNES = [[100, 100, 100, 100, 62], [100, 100, 100, 38]];

/** Chargement du texte : la forme de deux paragraphes, à la mesure du texte. */
export function SqueletteTexte() {
  return (
    <div role="status" lang="fr" className="lecteur-texte">
      <span className="sr-only">Chargement du chapitre…</span>
      <div aria-hidden="true" className="space-y-6">
        {LIGNES.map((paragraphe, i) => (
          <div key={i} className="space-y-3">
            {paragraphe.map((largeur, j) => (
              <Skeleton key={j} className={`h-4 rounded-sm ${VOILE}`} style={{ width: `${largeur}%` }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Chargement du lecteur (loading.tsx, F6) : le repère (livre et folio), l'ouverture du
 * chapitre (titre et durée, à leur interligne exact), la place des boutons de demande, puis
 * le texte.
 */
export function SqueletteLecteur() {
  return (
    <div className="lecteur-page">
      <ZoneChargement annonce="Chargement du chapitre…">
        <div className="lecteur-repere">
          <div className="flex min-h-11 items-center sm:min-h-9">
            <Barre className="h-4 w-44" />
          </div>
          <Barre className="h-7 w-36 shrink-0 rounded-full" />
        </div>
      </ZoneChargement>
      {/* La feuille, à sa place : l'ouverture puis le texte. */}
      <div className="lecteur">
        <div aria-hidden="true" className="lecteur-ouverture">
          <div className="text-[1.75rem] leading-[1.12] sm:text-[2.25rem] lg:text-[2.75rem]">
            <Barre className="inline-block h-[0.75em] w-[min(100%,11ch)] align-middle" />
          </div>
          <p className="mt-3 text-[0.9375rem] sm:mt-4">
            <Barre className="inline-block h-[0.8em] w-36 align-middle" />
          </p>
          <SqueletteDemandes />
        </div>
        <SqueletteTexte />
      </div>
    </div>
  );
}
