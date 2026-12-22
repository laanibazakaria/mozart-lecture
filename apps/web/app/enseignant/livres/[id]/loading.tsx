// Chargement de la fiche de travail (F6). Sous app/enseignant/livres/[id]/layout.tsx, qui a
// déjà jugé l'accès et l'existence : un livre introuvable répond 404 avant ce squelette.
import { SqueletteFicheTravail } from "@/components/enseignant/squelettes";

export default function ChargementFicheTravail() {
  return <SqueletteFicheTravail />;
}
