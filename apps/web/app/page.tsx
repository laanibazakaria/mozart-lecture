// Page d'accueil : le catalogue. Texte d'attente provisoire ; la recherche et la liste
// des livres arrivent avec le catalogue (jalon F1, lot 3).
export default function PageCatalogue() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-14 sm:px-6 sm:pt-20 lg:px-8">
      <h1 className="text-[2.5rem] sm:text-5xl">Catalogue</h1>
      <p className="mt-4 max-w-xl text-lg text-muted-foreground">
        Des livres du domaine public, à lire chapitre par chapitre, à résumer ou à écouter.
        Les rayons se remplissent bientôt.
      </p>
    </div>
  );
}
