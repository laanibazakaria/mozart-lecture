import { LibraryBig } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

// Page d'accueil : le catalogue. En F0, seulement un texte d'attente ;
// la recherche et la liste des livres arrivent au jalon F1.
export default function PageCatalogue() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <header className="max-w-2xl">
        <p className="text-sm font-medium tracking-wide text-ring uppercase">
          Bibliothèque numérique
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-primary sm:text-4xl">
          Catalogue
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">
          Des livres du domaine public, à lire chapitre par chapitre, à résumer ou à écouter.
        </p>
      </header>

      <Card className="mt-10 border-dashed bg-accent/60 shadow-none">
        <CardContent className="flex flex-col items-center gap-4 px-6 py-12 text-center">
          <span
            aria-hidden="true"
            className="flex size-14 items-center justify-center rounded-full bg-card text-primary ring-1 ring-border"
          >
            <LibraryBig className="size-7" />
          </span>
          <Badge className="bg-mise-en-avant text-mise-en-avant-foreground">Bientôt</Badge>
          <div className="max-w-md space-y-1.5">
            <h2 className="text-lg font-semibold text-foreground">
              Le catalogue se prépare
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Les livres apparaîtront ici très prochainement. Revenez bientôt pour commencer
              votre lecture.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
