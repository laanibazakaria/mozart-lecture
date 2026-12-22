"use client";

// Erreur inattendue dans /demandes (F6). Une panne de la passerelle, elle, a son état
// (ErreurDemandes, avec la référence x-request-id).
import { ErreurImprevue } from "@/components/erreur-imprevue";

export default function ErreurDemandes({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErreurImprevue error={error} retry={retry} titre="Vos demandes n’ont pas pu s’afficher" />;
}
