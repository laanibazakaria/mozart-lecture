// Inscription : /inscription?suivant=… . Le compte créé, l'utilisateur est connecté et mené
// à `suivant` (assaini). Déjà connecté, si /auth/moi le confirme : vers `suivant` aussitôt.
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FormulaireInscription } from "@/components/session/formulaire-inscription";
import { PageSession } from "@/components/session/page-session";
import { utilisateurCourant } from "@/lib/api/client";
import { adresseConnexion, cheminSuivant, meneALaLecture } from "@/lib/session/suivant";
import { typographier } from "@/lib/typographie";

export const metadata: Metadata = { title: "Inscription" };

export default async function PageInscription({ searchParams }: PageProps<"/inscription">) {
  const { suivant: brut } = await searchParams;
  const suivant = cheminSuivant(brut);
  if (await utilisateurCourant()) redirect(suivant);

  return (
    <PageSession
      titre="Créer un compte"
      phrase={
        meneALaLecture(suivant)
          ? "Créez votre compte pour reprendre votre lecture."
          : "Un compte suffit pour lire le texte des chapitres."
      }
      sortie={
        <>
          {typographier("Déjà un compte ?")}{" "}
          <Link
            href={adresseConnexion(suivant)}
            className="font-medium text-foreground underline decoration-muted-foreground decoration-1 underline-offset-4 hover:decoration-foreground hover:decoration-2"
          >
            Se connecter
          </Link>
        </>
      }
    >
      <FormulaireInscription suivant={suivant} />
    </PageSession>
  );
}
