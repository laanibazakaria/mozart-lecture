// Pied de page commun.
export function PiedDePage() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <p>
          <span className="font-medium text-foreground">MOZART Lecture</span>, bibliothèque
          numérique de livres du domaine public.
        </p>
        <p>ENSIAS · Systèmes distribués</p>
      </div>
    </footer>
  );
}
