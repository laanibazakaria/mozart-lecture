import { Badge } from "@/components/ui/badge";
import type { StatutRequete } from "@/lib/api/types";
import { LIBELLES_STATUT } from "@/lib/demandes/statut";

// Badge de statut d'une demande : un tampon rectangulaire, jamais une pastille, qui écrit
// toujours son mot (section 14 de la charte). L'avancement se lit aussi au remplissage :
// filet (en attente), plein orange (en cours, la variable --mise-en-avant que le skill
// réserve aux badges et statuts), plein pétrole (terminée), filet rouge brique (échec).
// Le Badge de shadcn est composé par la classe .badge-statut (globals.css), pas réécrit.
export function BadgeStatut({ statut }: { statut: StatutRequete }) {
  return (
    <Badge variant="outline" data-statut={statut} className="badge-statut">
      <span className="sr-only">Statut : </span>
      {LIBELLES_STATUT[statut]}
    </Badge>
  );
}
