// Tests de l'espace enseignant (F5) : formulaire de la fiche, erreurs, statut et dates.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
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
