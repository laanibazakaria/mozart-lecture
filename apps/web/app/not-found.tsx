import Link from "next/link";

// Page introuvable (404), dans le style des états du catalogue. Générique : rien de propre à
// la fiche d'un livre.
export default function PageIntrouvable() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 sm:pt-16 lg:px-8">
      <section
        aria-labelledby="titre-introuvable"
        className="max-w-xl border-t-2 border-foreground/85 pt-6 dark:border-foreground/60"
      >
        <h1 id="titre-introuvable" className="text-[2rem] leading-tight sm:text-4xl">
          Cette page est introuvable
        </h1>
        <p className="mt-3 text-muted-foreground">
          L’adresse est peut-être incomplète, ou la page n’existe pas encore.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex h-11 items-center rounded-sm text-[0.9375rem] font-medium underline decoration-muted-foreground decoration-1 underline-offset-4 hover:decoration-foreground hover:decoration-2"
        >
          Revenir au catalogue
        </Link>
      </section>
    </div>
  );
}
