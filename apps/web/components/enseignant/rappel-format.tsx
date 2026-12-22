import type { ReactNode } from "react";
import { typographier } from "@/lib/typographie";

// Rappel du format d'import (F5, section 15 de la charte), montré comme un exemple annoté et
// non comme un bloc technique : un extrait de manuscrit, tiré de docs/exemple-livre.txt, sur
// la feuille ; chaque ligne « ## » porte en marge le chapitre qu'elle ouvre. Les règles du
// contrat suivent, en phrases. Ni police à chasse fixe, ni bloc de code.

export const ID_RAPPEL_FORMAT = "rappel-format";

/** « ## » suivi d'une espace rendue visible (un petit crochet couché, comme ␣). */
function Marque() {
  return (
    <span className="rappel-marque">
      ##
      <span className="rappel-espace" aria-hidden="true" />
      <span className="sr-only"> suivi d’une espace, </span>
    </span>
  );
}

function Ligne({ children, note, discrete }: { children: ReactNode; note?: string; discrete?: boolean }) {
  return (
    <li className="rappel-ligne" data-discrete={discrete || undefined}>
      <span className="rappel-texte">{children}</span>
      {note && <span className="rappel-note">{note}</span>}
    </li>
  );
}

export function RappelFormat() {
  return (
    <figure id={ID_RAPPEL_FORMAT} aria-labelledby="titre-rappel-format" className="rappel-format" tabIndex={-1}>
      <figcaption>
        <h3 id="titre-rappel-format" className="text-xl">
          Le format du texte
        </h3>
        <p className="mt-2 text-[0.9375rem] text-muted-foreground">
          {typographier("Une ligne qui commence par « ## » suivi d’une espace ouvre chaque chapitre, et en donne le titre.")}
        </p>
      </figcaption>

      <ol className="rappel-exemple" aria-label="Exemple : le début de docs/exemple-livre.txt">
        <Ligne discrete note="ignorée">
          LE TRAIN DU MATIN
        </Ligne>
        <Ligne note="→ chapitre 1">
          <Marque />
          <span className="rappel-titre">Le départ</span>
        </Ligne>
        <Ligne discrete>Le train quitte la gare…</Ligne>
        <Ligne note="→ chapitre 2">
          <Marque />
          <span className="rappel-titre">La traversée</span>
        </Ligne>
        <Ligne discrete>La plaine défile…</Ligne>
        <Ligne note="→ chapitre 3">
          <Marque />
          <span className="rappel-titre">{typographier("L'arrivée")}</span>
        </Ligne>
        <Ligne discrete>Le pont de fer apparaît…</Ligne>
      </ol>

      <ul className="rappel-regles">
        <li>{typographier("Ce qui précède le premier chapitre (la page de titre) est ignoré.")}</li>
        <li>{typographier("Sans aucune ligne « ## », tout le texte forme un seul chapitre, « Texte intégral ».")}</li>
        <li>Un fichier .txt enregistré en UTF-8, de 2&nbsp;Mo au plus.</li>
        <li>{typographier("Un nouvel import remplace tout le texte du livre.")}</li>
      </ul>
    </figure>
  );
}
