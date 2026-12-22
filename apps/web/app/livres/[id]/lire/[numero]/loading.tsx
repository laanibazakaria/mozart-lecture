// Chargement du lecteur (F6). Sous les layouts du livre et du chapitre, qui ont déjà jugé
// l'existence : un chapitre introuvable répond 404 avant ce squelette.
import { SqueletteLecteur } from "@/components/lecteur/etats";

export default function ChargementLecteur() {
  return <SqueletteLecteur />;
}
