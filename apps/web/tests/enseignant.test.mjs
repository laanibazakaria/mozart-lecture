// Tests de l'espace enseignant (F5) : formulaire de la fiche, erreurs, statut et dates.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  adresseLivreEnseignant,
  ERREUR_ACCES_ENSEIGNANT,
  ERREUR_SESSION_EXPIREE_LIVRE,
  erreurDeCreation,
  MESSAGES_LIVRE,
  validerLivre,
} from "../lib/enseignant/formulaire-livre.ts";
import { aEteModifie, dateLivre, LIBELLES_STATUT_LIVRE, lireCree } from "../lib/enseignant/statut.ts";
import { ERREUR_CHAMPS_REFUSES } from "../lib/session/formulaires.ts";
import {
  formaterTaille,
  MESSAGES_FICHIER,
  TAILLE_MAX_IMPORT,
  verifierFichier,
} from "../lib/enseignant/fichier.ts";
import {
  DELAI_PUBLICATION_MS,
  ERREUR_IMPORT_ILLISIBLE,
  ERREUR_SESSION_EXPIREE_IMPORT,
  ERREUR_TEXTE_REFUSE,
  erreurDImport,
  etatPublication,
  formaterChapitres,
  lireImport,
  MESSAGE_FICHIER_REFUSE_413,
} from "../lib/enseignant/formulaire-import.ts";
import { estImportDe } from "../lib/api/validation.ts";

const formulaire = (champs) => {
  const donnees = new FormData();
  for (const [nom, valeur] of Object.entries(champs)) donnees.append(nom, valeur);
  return donnees;
};
const complet = { titre: "Le Train du matin", auteur: "Anonyme", annee: "", langue: "fr", resume: "" };
const erreurApi = (genre) => ({ genre, messageUtilisateur: `message ${genre}`, requestId: "ref-42" });

describe("validation de la fiche d'un livre", () => {
  it("accepte une fiche minimale, sans clé pour l'année ni le résumé", () => {
    const lu = validerLivre(formulaire(complet));
    assert.equal(lu.ok, true);
    assert.deepEqual(lu.corps, { titre: "Le Train du matin", auteur: "Anonyme", langue: "fr" });
  });

  it("envoie l'année en nombre et le résumé, sans blancs autour, sans typographie", () => {
    const lu = validerLivre(
      formulaire({ ...complet, titre: "  L'Été  ", annee: " 1862 ", resume: " Un récit : bref. " }),
    );
    assert.equal(lu.ok, true);
    assert.deepEqual(lu.corps, {
      titre: "L'Été",
      auteur: "Anonyme",
      annee: 1862,
      langue: "fr",
      resume: "Un récit : bref.",
    });
  });

  it("accepte une année négative et met la langue en minuscules", () => {
    const lu = validerLivre(formulaire({ ...complet, annee: "-800", langue: " EN " }));
    assert.equal(lu.ok, true);
    assert.equal(lu.corps.annee, -800);
    assert.equal(lu.corps.langue, "en");
  });

  it("exige le titre, l'auteur et la langue", () => {
    const lu = validerLivre(formulaire({ titre: "  ", auteur: "", annee: "", langue: "", resume: "" }));
    assert.equal(lu.ok, false);
    assert.deepEqual(lu.erreurs, {
      titre: MESSAGES_LIVRE.titreVide,
      auteur: MESSAGES_LIVRE.auteurVide,
      langue: MESSAGES_LIVRE.langueVide,
    });
  });

  it("refuse une année qui n'est pas un entier écrit en chiffres", () => {
    for (const annee of ["1862.5", "vers 1862", "1e3", "١٨٦٢", "99999999999999999999"]) {
      const lu = validerLivre(formulaire({ ...complet, annee }));
      assert.equal(lu.ok, false, annee);
      assert.equal(lu.erreurs.annee, MESSAGES_LIVRE.anneeInvalide, annee);
    }
  });

  it("refuse un code de langue qui n'a pas deux lettres", () => {
    for (const langue of ["fra", "f", "français", "f1"]) {
      const lu = validerLivre(formulaire({ ...complet, langue }));
      assert.equal(lu.erreurs?.langue, MESSAGES_LIVRE.langueInvalide, langue);
    }
  });

  it("garde les valeurs saisies pour les remettre après une erreur", () => {
    const lu = validerLivre(formulaire({ ...complet, auteur: "", resume: "Un résumé" }));
    assert.equal(lu.valeurs.titre, "Le Train du matin");
    assert.equal(lu.valeurs.resume, "Un résumé");
  });

  it("traite un champ absent ou un fichier comme un champ vide", () => {
    const donnees = formulaire({ auteur: "A", langue: "fr" });
    donnees.append("titre", new Blob(["x"]), "titre.txt");
    const lu = validerLivre(donnees);
    assert.equal(lu.erreurs?.titre, MESSAGES_LIVRE.titreVide);
  });
});

describe("erreurs de la création", () => {
  it("400 : champs refusés, 401 : se connecter, 403 : réservé aux enseignants", () => {
    assert.deepEqual(erreurDeCreation(erreurApi("requete-invalide")), { erreur: ERREUR_CHAMPS_REFUSES });
    assert.deepEqual(erreurDeCreation(erreurApi("non-connecte")), {
      erreur: ERREUR_SESSION_EXPIREE_LIVRE,
      connexion: true,
    });
    assert.deepEqual(erreurDeCreation(erreurApi("interdit")), { erreur: ERREUR_ACCES_ENSEIGNANT });
  });

  it("une panne donne son titre, son message et la référence", () => {
    const { erreur } = erreurDeCreation(erreurApi("injoignable"));
    assert.equal(erreur.titre, "Le service est injoignable.");
    assert.equal(erreur.message, "message injoignable");
    assert.equal(erreur.reference, "ref-42");
  });

  it("mène à la page de travail du livre créé", () => {
    const id = "6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f";
    assert.equal(adresseLivreEnseignant(id), `/enseignant/livres/${id}`);
    assert.equal(adresseLivreEnseignant(id, true), `/enseignant/livres/${id}?cree=1`);
  });
});

describe("statut et dates d'une fiche", () => {
  it("écrit toujours le mot du statut", () => {
    assert.equal(LIBELLES_STATUT_LIVRE.brouillon, "Brouillon");
    assert.equal(LIBELLES_STATUT_LIVRE.disponible, "Disponible");
  });

  it("date dans le fuseau de l'école, avec l'heure à la française", () => {
    // Le décalage de Casablanca dépend des données de fuseaux du système : comme pour les
    // demandes (F4), on vérifie le fuseau par défaut contre lui-même, et le format ailleurs.
    assert.equal(dateLivre("2026-12-21T22:58:00Z"), dateLivre("2026-12-21T22:58:00Z", "Africa/Casablanca"));
    assert.equal(dateLivre("2026-12-21T22:58:00Z", "Europe/Paris"), "21\u00a0déc.\u00a02026, 23\u00a0h\u00a058");
    assert.equal(dateLivre("2026-03-05T08:05:00Z", "UTC"), "5\u00a0mars\u00a02026, 08\u00a0h\u00a005");
    assert.equal(dateLivre("pas une date"), null);
  });

  it("dit si la fiche a été modifiée après sa création", () => {
    assert.equal(aEteModifie({ creeLe: "2026-12-21T10:00:00Z", majLe: "2026-12-21T10:00:00Z" }), false);
    assert.equal(aEteModifie({ creeLe: "2026-12-21T10:00:00Z", majLe: "2026-12-21T10:00:05Z" }), true);
    assert.equal(aEteModifie({ creeLe: "x", majLe: "2026-12-21T10:00:05Z" }), false);
  });

  it("ne lit « cree » que sous la forme cree=1", () => {
    assert.equal(lireCree("1"), true);
    for (const brut of [undefined, "0", "oui", ["1", "1"]]) assert.equal(lireCree(brut), false);
  });
});

describe("vérification du fichier à importer", () => {
  const fichier = (name, size, type = "text/plain") => ({ name, size, type });

  it("compte 2 Mo comme la passerelle : 2 097 152 octets, ce nombre compris", () => {
    assert.equal(TAILLE_MAX_IMPORT, 2_097_152);
    assert.equal(verifierFichier(fichier("livre.txt", 2_097_152)), null);
    assert.equal(verifierFichier(fichier("livre.txt", 2_097_153)), "Le fichier pèse 2,1\u00a0Mo : la limite est de 2 Mo.");
  });

  it("n'accepte qu'un .txt de type text/plain, ou sans type", () => {
    assert.equal(verifierFichier(fichier("livre.TXT", 10)), null);
    assert.equal(verifierFichier(fichier("livre.txt", 10, "")), null);
    assert.equal(verifierFichier(fichier("livre.txt", 10, "text/plain;charset=utf-8")), null);
    for (const [nom, type] of [["livre.pdf", "application/pdf"], ["livre.md", "text/markdown"], ["livre.txt", "application/pdf"], ["txt", "text/plain"], ["livre.txt.exe", ""]]) {
      assert.equal(verifierFichier(fichier(nom, 10, type)), MESSAGES_FICHIER.type, nom);
    }
  });

  it("demande un fichier quand aucun n'est choisi", () => {
    assert.equal(verifierFichier(null), MESSAGES_FICHIER.absent);
    assert.equal(verifierFichier(fichier("", 0, "application/octet-stream")), MESSAGES_FICHIER.absent);
  });

  it("laisse partir un fichier vide nommé : la passerelle juge du contenu (400)", () => {
    assert.equal(verifierFichier(fichier("vide.txt", 0)), null);
  });

  it("écrit la taille comme la limite la compte, arrondie au dixième supérieur", () => {
    assert.equal(formaterTaille(1), "1\u00a0octet");
    assert.equal(formaterTaille(869), "869\u00a0octets");
    assert.equal(formaterTaille(12_700), "12,5\u00a0Ko");
    assert.equal(formaterTaille(2_097_152), "2\u00a0Mo");
    assert.equal(formaterTaille(2_621_440), "2,5\u00a0Mo");
  });

  it("vérifie un vrai File de Node, comme dans la Server Action", () => {
    assert.equal(verifierFichier(new File(["## Un\nTexte."], "exemple.txt", { type: "text/plain" })), null);
    assert.equal(verifierFichier(new File(["%PDF"], "exemple.pdf", { type: "application/pdf" })), MESSAGES_FICHIER.type);
  });
});

describe("lecture et erreurs de l'import", () => {
  const livreId = "6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f";
  const champs = (fichier, autres = {}) => {
    const donnees = formulaire({ livreId, statutAvant: "brouillon", majLeAvant: "2026-12-21T22:58:00.000Z", ...autres });
    if (fichier) donnees.append("fichier", fichier);
    return donnees;
  };

  it("lit un fichier valable et les champs cachés", () => {
    const lu = lireImport(champs(new File(["## Un\nTexte."], "livre.txt", { type: "text/plain" })));
    assert.equal(lu.ok, true);
    assert.equal(lu.livreId, livreId);
    assert.equal(lu.fichier.name, "livre.txt");
    assert.equal(lu.statutAvant, "brouillon");
  });

  it("refuse, avant tout appel, un fichier absent, d'un autre type ou trop gros", () => {
    assert.deepEqual(lireImport(champs(null)), { ok: false, erreurFichier: MESSAGES_FICHIER.absent, erreur: null });
    assert.equal(lireImport(champs(new File(["x"], "livre.pdf", { type: "application/pdf" }))).erreurFichier, MESSAGES_FICHIER.type);
    const gros = new File([new Uint8Array(TAILLE_MAX_IMPORT + 1)], "livre.txt", { type: "text/plain" });
    assert.match(lireImport(champs(gros)).erreurFichier, /limite est de 2 Mo/);
  });

  it("refuse des champs cachés abîmés, sans appel", () => {
    const fichier = new File(["x"], "livre.txt", { type: "text/plain" });
    for (const autres of [{ livreId: "abc" }, { statutAvant: "publie" }, { majLeAvant: "hier" }]) {
      assert.deepEqual(lireImport(champs(fichier, autres)), { ok: false, erreurFichier: null, erreur: ERREUR_IMPORT_ILLISIBLE });
    }
  });

  it("400 : texte refusé ; 413 : sous le champ ; 401 : se connecter ; 403 : réservé", () => {
    assert.deepEqual(erreurDImport(erreurApi("requete-invalide")), { erreurFichier: null, erreur: ERREUR_TEXTE_REFUSE });
    assert.deepEqual(erreurDImport(erreurApi("trop-volumineux")), { erreurFichier: MESSAGE_FICHIER_REFUSE_413, erreur: null });
    assert.deepEqual(erreurDImport(erreurApi("non-connecte")), { erreurFichier: null, erreur: ERREUR_SESSION_EXPIREE_IMPORT, connexion: true });
    assert.deepEqual(erreurDImport(erreurApi("interdit")), { erreurFichier: null, erreur: ERREUR_ACCES_ENSEIGNANT });
    assert.equal(erreurDImport(erreurApi("delai")).erreur.reference, "ref-42");
  });

  it("valide la réponse 202 : l'Import du livre demandé", () => {
    const valide = estImportDe(livreId);
    assert.equal(valide({ livreId: livreId.toUpperCase(), nbChapitres: 3, nbMots: 109 }), true);
    assert.equal(valide({ livreId: "autre", nbChapitres: 3, nbMots: 109 }), false);
    assert.equal(valide({ livreId, nbChapitres: -1, nbMots: 109 }), false);
    assert.equal(valide({ livreId, nbChapitres: 3 }), false);
  });

  it("écrit le nombre de chapitres", () => {
    assert.equal(formaterChapitres(1), "1\u00a0chapitre");
    assert.equal(formaterChapitres(3), "3\u00a0chapitres");
  });
});

describe("suivi de la publication", () => {
  const importe = (statutAvant, majLeAvant = "2026-12-21T10:00:00Z") => ({
    nbChapitres: 3, nbMots: 109, statutAvant, majLeAvant,
  });

  it("rien à suivre sans import", () => {
    assert.equal(etatPublication(null, { statut: "brouillon", majLe: "x" }, 0), "aucune");
  });

  it("un premier import est publié quand le livre devient disponible", () => {
    const i = importe("brouillon");
    assert.equal(etatPublication(i, { statut: "brouillon", majLe: i.majLeAvant }, 2_000), "en-cours");
    assert.equal(etatPublication(i, { statut: "disponible", majLe: i.majLeAvant }, 2_000), "publiee");
  });

  it("un remplacement est publié quand la fiche change (majLe)", () => {
    const i = importe("disponible");
    assert.equal(etatPublication(i, { statut: "disponible", majLe: i.majLeAvant }, 2_000), "en-cours");
    assert.equal(etatPublication(i, { statut: "disponible", majLe: "2026-12-21T10:00:07Z" }, 2_000), "publiee");
  });

  it("au-delà du délai, la publication « tarde » et le suivi s'arrête", () => {
    const i = importe("brouillon");
    assert.equal(etatPublication(i, { statut: "brouillon", majLe: i.majLeAvant }, DELAI_PUBLICATION_MS), "en-cours");
    assert.equal(etatPublication(i, { statut: "brouillon", majLe: i.majLeAvant }, DELAI_PUBLICATION_MS + 1), "tarde");
  });

  it("ne mesure le délai qu'avec l'horloge du navigateur, jamais une date du serveur", () => {
    // Une horloge de serveur en avance ou en retard d'une heure ne change rien : la réponse
    // n'est pas datée, seul compte le temps écoulé mesuré par le navigateur.
    const avance = { ...importe("brouillon"), instant: Date.now() + 3_600_000 };
    const retard = { ...importe("brouillon"), instant: Date.now() - 3_600_000 };
    const livre = { statut: "brouillon", majLe: avance.majLeAvant };
    assert.equal(etatPublication(avance, livre, 1_000), "en-cours");
    assert.equal(etatPublication(retard, livre, 1_000), "en-cours");
    assert.equal(etatPublication(retard, livre, DELAI_PUBLICATION_MS + 1), "tarde");
  });

  it("la Server Action ne date pas l'import", () => {
    const source = readFileSync(new URL("../lib/enseignant/actions-import.ts", import.meta.url), "utf8");
    assert.doesNotMatch(source, /Date\.now\(\)|new Date\(/);
  });
});