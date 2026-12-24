// Pied de page commun (direction Atelier) : ce qu'est la bibliothèque, puis comment elle
// est composée, sous un filet fin.
export function PiedDePage() {
  return (
    <footer className="mt-16 border-t border-border sm:mt-24">
      <div className="mx-auto grid w-full max-w-6xl gap-3 px-4 py-8 sm:grid-cols-[1fr_auto] sm:items-end sm:gap-8 sm:px-6 lg:px-8">
        <p className="max-w-md">
          <span className="font-heading text-lg font-semibold">mozart</span>{" "}
          <span className="font-heading text-lg">lecture</span>
          <span className="mt-1 block text-sm text-muted-foreground">
            Une bibliothèque de livres du domaine public, à lire chapitre par chapitre, à
            résumer ou à écouter.
          </span>
        </p>
        <p className="text-sm text-muted-foreground sm:text-right">
          Composé en Inter et Space Grotesk ; les livres, en Newsreader.
          <span className="block">Atelier de systèmes distribués, ENSIAS.</span>
        </p>
      </div>
    </footer>
  );
}
