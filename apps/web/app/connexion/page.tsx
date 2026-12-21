// Connexion : /connexion?suivant=… . `suivant` est assaini (chemin interne, sinon l'accueil).
// Un utilisateur déjà connecté, si /auth/moi le confirme, part aussitôt vers `suivant` ;
// avec un cookie refusé ou une passerelle en panne, le formulaire s'affiche.
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FormulaireConnexion } from "@/components/session/formulaire-connexion";
import { PageSession } from "@/components/session/page-session";
import { utilisateurCourant } from "@/lib/api/client";
import { adresseInscription, cheminSuivant, meneALaLecture } from "@/lib/session/suivant";
import { typographier } from "@/lib/typographie";

export const metadata: Metadata = { title: "Connexion" };

export default async function PageConnexion({ searchParams }: PageProps<"/connexion">) {
  const { suivant: brut } = await searchParams;
  const suivant = cheminSuivant(brut);
  if (await utilisateurCourant()) redirect(suivant);

  return (
    <PageSession
      titre="Se connecter"
      phrase={
        meneALaLecture(suivant)
          ? "Connectez-vous pour reprendre votre lecture."
          : "Connectez-vous pour lire le texte des chapitres."
      }
      sortie={
        <>
          {typographier("Pas encore de compte ?")}{" "}
          <Link
            href={adresseInscription(suivant)}
            className="font-medium text-foreground underline decoration-muted-foreground decoration-1 underline-offset-4 hover:decoration-foreground hover:decoration-2"
          >
            Créer un compte
          </Link>
        </>
      }
    >
      <FormulaireConnexion suivant={suivant} />
    </PageSession>
  );
}
