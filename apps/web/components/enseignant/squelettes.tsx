import { classeTitreTravail, classeTuile, classeTuiles } from "@/components/enseignant/fiche-travail";
import { RappelFormat } from "@/components/enseignant/rappel-format";
import { RepereEnseignant } from "@/components/enseignant/repere";
import {
  Barre,
  BoutonSquelette,
  ChampSquelette,
  TexteVoile,
  TitreSquelette,
  ZoneChargement,
} from "@/components/squelette";
import { ADRESSE_ESPACE_ENSEIGNANT } from "@/lib/enseignant/formulaire-livre";

// Chargement de l'espace enseignant (loading.tsx, F6), à la forme des deux pages : le
// formulaire de la fiche (étape 1), la fiche de travail et l'étape du texte (étape 2).
// Libellés, aides et rappel du format sont de vrais textes ; les données, des barres.

/** Les champs du formulaire de la fiche (components/enseignant/formulaire-livre.tsx). */
export function SqueletteFormulaireLivre() {
  return (
    <ZoneChargement annonce="Chargement du formulaire…">
      <ChampSquelette libelle="Titre" />
      <ChampSquelette libelle="Auteur" />
      <div className="champs-paire">
        <ChampSquelette libelle="Année" aide="Facultative. En chiffres, par exemple 1862." />
        <ChampSquelette libelle="Langue" aide="Code à deux lettres, par exemple fr ou en." />
      </div>
      <ChampSquelette
        libelle="Résumé"
        hauteur="h-36"
        aide="Facultatif. Il paraîtra sur la fiche publique du livre."
      />
      <BoutonSquelette libelle="Créer la fiche" />
    </ZoneChargement>
  );
}

/** La fiche de travail (étape 2 sur 2) : repère, fiche, puis l'étape du texte. */
export function SqueletteFicheTravail() {
  return (
    <div className="atelier-page">
      <div className="max-w-[56rem]">
        <RepereEnseignant retour={{ href: ADRESSE_ESPACE_ENSEIGNANT, libelle: "Ajouter un livre" }} etape={2} />
        <div className="atelier-ouverture">
          <ZoneChargement annonce="Chargement de la fiche du livre…">
            <div className="atelier">
              <div className="atelier-couverture">
                <Barre className="aspect-[2/3] w-full rounded-[2px_4px_4px_2px]" />
              </div>
              <div className="atelier-titre">
                <TitreSquelette className={classeTitreTravail} />
                <div className="mt-2 text-base sm:mt-3 sm:text-lg">
                  <Barre className="inline-block h-[0.7em] w-[min(100%,9ch)] align-middle" />
                </div>
              </div>
              <div className="atelier-infos">
                <div className={classeTuiles}>
                  {Array.from({ length: 4 }, (_, i) => (
                    <div key={i} className={classeTuile}>
                      <div className="flex h-4 items-center">
                        <Barre className="h-3 w-14" />
                      </div>
                      <div className="mt-0.5 flex h-6 items-center">
                        <Barre className="h-4" style={{ width: `${3 + (i % 3) * 1.25}rem` }} />
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-4 max-w-[38rem] text-[0.9375rem]">
                  <TexteVoile>
                    Ce livre est un brouillon : il n’apparaît pas encore dans le catalogue. Il y
                    entrera quelques secondes après l’import de son texte.
                  </TexteVoile>
                </p>
              </div>
              <div className="atelier-suite">
                <div className="import">
                  <div className="import-colonne">
                    <h2 className="text-xl sm:text-2xl">Le texte</h2>
                    <p className="mt-2 text-[0.9375rem] sm:text-base">
                      <TexteVoile>Choisissez le fichier du livre, puis importez-le.</TexteVoile>
                    </p>
                    {/* Le champ de fichier dans son état initial : la zone de dépôt (un cadre
                        de la page, sans donnée), le bouton en barre, les lignes du dessous. */}
                    <div className="mt-6">
                      <div className="champ">
                        <p className="mb-2 text-[0.9375rem] leading-snug font-medium">Fichier texte</p>
                        <div className="zone-depot">
                          <Barre className="bouton-fichier border-transparent">
                            <span className="invisible">Choisir un fichier</span>
                          </Barre>
                          <span className="zone-depot-indication">ou déposez-le ici</span>
                        </div>
                        <p className="champ-choix text-muted-foreground">Aucun fichier choisi.</p>
                        <p className="champ-aide">
                          Un texte .txt en UTF-8, de 2&nbsp;Mo au plus.{" "}
                          <span className="text-foreground underline decoration-muted-foreground underline-offset-4">
                            Voir le format attendu
                          </span>
                        </p>
                      </div>
                      <BoutonSquelette libelle="Importer le texte" />
                    </div>
                  </div>
                  <RappelFormat />
                </div>
              </div>
            </div>
          </ZoneChargement>
        </div>
      </div>
    </div>
  );
}
