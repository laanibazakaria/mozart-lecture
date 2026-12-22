import { Badge } from "@/components/ui/badge";
import type { StatutLivre } from "@/lib/api/types";
import { LIBELLES_STATUT_LIVRE } from "@/lib/enseignant/statut";

// Statut d'un livre : le tampon des demandes (F4, .badge-statut), qui écrit toujours son mot.
// Brouillon : un filet et un texte d'encre douce, sans fond (pas encore publié) ; disponible :
// un plein pétrole. Le sens tient au mot et au remplissage, jamais à la seule couleur ; pas
// d'orange : un statut stable n'est pas « en cours » (section 15 de la charte).
export function BadgeStatutLivre({ statut }: { statut: StatutLivre }) {
  return (
    <Badge variant="outline" data-statut={statut} className="badge-statut">
      <span className="sr-only">Statut : </span>
      {LIBELLES_STATUT_LIVRE[statut]}
    </Badge>
  );
}
