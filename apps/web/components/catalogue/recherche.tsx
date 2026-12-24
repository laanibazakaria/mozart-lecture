import Form from "next/form";
import { SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LONGUEUR_MAX_RECHERCHE } from "@/lib/catalogue/parametres";

type RechercheProps = {
  q: string | null;
  langue: string | null;
};

// Recherche du catalogue : un formulaire GET (next/form) qui écrit ?q=… dans l'URL et
// navigue côté client. Il garde la langue choisie et repart de la page 1.
export function Recherche({ q, langue }: RechercheProps) {
  return (
    <Form action="/" role="search" className="w-full max-w-xl">
      <Label htmlFor="recherche" className="mb-2 text-[0.9375rem]">
        Rechercher un titre ou un auteur
      </Label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-[1.125rem] -translate-y-1/2 text-muted-foreground"
          />
          <Input
            // La clé remet le champ à jour quand la recherche change par un lien.
            key={q ?? ""}
            id="recherche"
            name="q"
            type="search"
            defaultValue={q ?? ""}
            maxLength={LONGUEUR_MAX_RECHERCHE}
            autoComplete="off"
            enterKeyHint="search"
            className="h-11 rounded-lg bg-card pr-3 pl-10 text-base md:text-base dark:bg-card"
          />
        </div>
        {langue && <input type="hidden" name="langue" value={langue} />}
        <Button type="submit" className="h-11 rounded-lg px-5 text-[0.9375rem]">
          Rechercher
        </Button>
      </div>
    </Form>
  );
}
