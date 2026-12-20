import Form from "next/form";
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
          className="h-11 rounded-md bg-card px-3 text-base md:text-base dark:bg-card"
        />
        {langue && <input type="hidden" name="langue" value={langue} />}
        <Button type="submit" className="h-11 rounded-md px-5 text-[0.9375rem]">
          Rechercher
        </Button>
      </div>
    </Form>
  );
}
