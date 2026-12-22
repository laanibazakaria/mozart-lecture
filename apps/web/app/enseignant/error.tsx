"use client";

// Erreur inattendue dans l'espace enseignant (F6). Une panne de la passerelle, elle, a son
// état (ErreurEnseignant, avec la référence x-request-id).
import { ErreurImprevue } from "@/components/erreur-imprevue";

export default function ErreurEnseignant({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <ErreurImprevue error={error} retry={retry} titre="L’espace enseignant n’a pas pu s’afficher" />
  );
}
