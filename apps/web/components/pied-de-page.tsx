// Pied de page commun, à la manière d'un colophon : ce qu'est la bibliothèque, puis
// comment elle est composée.
export function PiedDePage() {
  return (
    <footer className="mt-16 sm:mt-24">
      <div aria-hidden="true">
        <div className="border-t border-foreground/25 dark:border-foreground/20" />
        <div className="mt-[3px] border-t-2 border-foreground/85 dark:border-foreground/60" />
      </div>
      <div className="mx-auto grid w-full max-w-6xl gap-3 px-4 py-8 sm:grid-cols-[1fr_auto] sm:items-end sm:gap-8 sm:px-6 lg:px-8">
        <p className="max-w-md">
          <span className="font-serif text-lg font-semibold">MOZART</span>{" "}
          <span className="font-serif text-lg italic">Lecture</span>
          <span className="mt-1 block text-sm text-muted-foreground">
            Une bibliothèque de livres du domaine public, à lire chapitre par chapitre, à
            résumer ou à écouter.
          </span>
        </p>
        <p className="text-sm text-muted-foreground sm:text-right">
          Composé en Newsreader et Instrument Sans.
          <span className="block">Atelier de systèmes distribués, ENSIAS.</span>
        </p>
      </div>
    </footer>
  );
}
