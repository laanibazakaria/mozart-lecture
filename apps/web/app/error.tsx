"use client";

// Filet de sécurité pour une erreur inattendue, sous le layout racine : l'en-tête et le pied
// de page restent. Contenu partagé : components/erreur-imprevue.tsx.
import { ErreurImprevue } from "@/components/erreur-imprevue";

export default function Erreur({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErreurImprevue error={error} retry={retry} />;
}
