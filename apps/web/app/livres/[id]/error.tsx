"use client";

// Erreur inattendue dans la fiche ou le lecteur (F6) : « Réessayer » ne rend de nouveau que
// ce segment, sous la vérification du livre. Une panne de la passerelle, elle, a son état.
import { ErreurImprevue } from "@/components/erreur-imprevue";

export default function ErreurLivre({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErreurImprevue error={error} retry={retry} titre="Cette page du livre n’a pas pu s’afficher" />;
}
