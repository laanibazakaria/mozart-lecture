// Tests des demandes (F4) : validation d'une Requete, formulaire d'une demande, statuts,
// annonces, livres sans doublon, dates du registre, en-tête Idempotency-Key.
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { estIdMongo, estRequete } from "../lib/api/validation.ts";
import { appelerJson } from "../lib/api/http.ts";
import {
  adresseApresDemande,
  ERREUR_DEMANDE_REFUSEE,
  ERREUR_SESSION_EXPIREE,
  erreurDeDemande,
  lireDemande,
  nouvelleCle,
} from "../lib/demandes/formulaire.ts";
import {
  aDesDemandesActives,
  annonces,
  dateDemande,
  estActive,
  idsLivres,
  LIBELLES_STATUT,
  lireNouvelle,
  objetDemande,
  triees,
} from "../lib/demandes/statut.ts";

const LIVRE = "3f2b8c1e-4d5a-4b6c-8e7f-9a0b1c2d3e4f";
const CLE = "0d6f3a2b-1c4e-4f5a-9b8c-7d6e5f4a3b2c";

const requete = (champs = {}) => ({
  id: "6a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d",
  livreId: LIVRE,
  chapitre: 2,
  type: "RESUME",
  statut: "en_attente",
  resultatId: null,
  erreur: null,
  creeLe: "2026-12-21T21:54:00.000Z",
  majLe: "2026-12-21T21:54:00.000Z",
  ...champs,
});

function formulaire(champs) {
  const donnees = new FormData();
  for (const [nom, valeur] of Object.entries(champs)) donnees.set(nom, valeur);
  return donnees;
}

describe("estRequete", () => {
  it("accepte une demande du contrat, à chaque statut", () => {
    assert.ok(estRequete(requete()));
    assert.ok(estRequete(requete({ statut: "en_cours" })));
    assert.ok(estRequete(requete({ statut: "termine", resultatId: "65a1b2c3d4e5f60718293a4b" })));
    assert.ok(estRequete(requete({ statut: "echec", erreur: "Chapitre introuvable." })));
    assert.ok(estRequete(requete({ type: "AUDIO" })));
  });

  it("refuse ce qui sort du contrat", () => {
    assert.ok(!estRequete(requete({ statut: "fini" })));
    assert.ok(!estRequete(requete({ type: "resume" })));
    assert.ok(!estRequete(requete({ chapitre: 0 })));
    assert.ok(!estRequete(requete({ chapitre: "2" })));
    assert.ok(!estRequete(requete({ id: "pas-un-uuid" })));
    assert.ok(!estRequete(requete({ erreur: 3 })));
    assert.ok(!estRequete(requete({ resultatId: "court" })));
    // Terminée sans résultat : rien à lire.
    assert.ok(!estRequete(requete({ statut: "termine", resultatId: null })));
    assert.ok(!estRequete(null));
  });

  it("reconnaît un identifiant MongoDB de 24 caractères hexadécimaux", () => {
    assert.ok(estIdMongo("65a1b2c3d4e5f60718293a4b"));
    assert.ok(!estIdMongo("65a1b2c3d4e5f60718293a4"));
    assert.ok(!estIdMongo("65a1b2c3d4e5f60718293a4g"));
  });
});

describe("formulaire d'une demande", () => {
  const valide = { livreId: LIVRE, chapitre: "2", type: "AUDIO", cle: CLE };

  it("lit une demande valide", () => {
    assert.deepEqual(lireDemande(formulaire(valide)), {
      ok: true,
      corps: { livreId: LIVRE, chapitre: 2, type: "AUDIO" },
      cle: CLE,
    });
  });

  it("refuse un champ falsifié, sans rien envoyer", () => {
    for (const [nom, valeur] of [
      ["livreId", "abc"],
      ["chapitre", "0"],
      ["chapitre", "02"],
      ["chapitre", "1.5"],
      ["chapitre", "-1"],
      ["chapitre", "abc"],
      ["type", "resume"],
      ["type", "VIDEO"],
      ["cle", ""],
      ["cle", "pas-une-cle"],
    ]) {
      assert.deepEqual(lireDemande(formulaire({ ...valide, [nom]: valeur })), { ok: false }, `${nom}=${valeur}`);
    }
    const sansCle = formulaire(valide);
    sansCle.delete("cle");
    assert.deepEqual(lireDemande(sansCle), { ok: false });
  });

  it("crée une clé UUID différente à chaque formulaire", () => {
    const a = nouvelleCle();
    const b = nouvelleCle();
    assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    assert.notEqual(a, b);
  });

  it("traduit les erreurs de la passerelle", () => {
    const erreur = (genre) => ({ genre, messageUtilisateur: "Message.", requestId: "r-1" });
    assert.deepEqual(erreurDeDemande(erreur("non-connecte")), { erreur: ERREUR_SESSION_EXPIREE, connexion: true });
    assert.deepEqual(erreurDeDemande(erreur("requete-invalide")), { erreur: ERREUR_DEMANDE_REFUSEE });
    const panne = erreurDeDemande(erreur("injoignable")).erreur;
    assert.equal(panne.reference, "r-1");
    assert.equal(panne.titre, "Le service est injoignable.");
  });

  it("mène à /demandes en désignant la demande envoyée", () => {
    assert.equal(adresseApresDemande("6a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d"), "/demandes?nouvelle=6a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d");
  });
});

describe("statuts et suivi", () => {
  it("nomme chaque statut par un mot", () => {
    assert.deepEqual(Object.values(LIBELLES_STATUT), ["En attente", "En cours", "Terminée", "Échec"]);
  });

  it("ne suit que les demandes en attente ou en cours", () => {
    assert.ok(estActive("en_attente"));
    assert.ok(estActive("en_cours"));
    assert.ok(!estActive("termine"));
    assert.ok(!estActive("echec"));
    assert.ok(aDesDemandesActives([{ statut: "termine" }, { statut: "en_cours" }]));
    assert.ok(!aDesDemandesActives([{ statut: "termine" }, { statut: "echec" }]));
    assert.ok(!aDesDemandesActives([]));
  });

  it("lit chaque livre une seule fois, dans l'ordre de la liste", () => {
    const autre = "11111111-2222-4333-8444-555555555555";
    assert.deepEqual(
      idsLivres([{ livreId: LIVRE }, { livreId: autre }, { livreId: LIVRE.toUpperCase() }, { livreId: autre }]),
      [LIVRE, autre],
    );
  });

  it("trie de la plus récente à la plus ancienne, en gardant l'ordre reçu à date égale", () => {
    const a = { id: "a", creeLe: "2026-12-21T10:00:00Z" };
    const b = { id: "b", creeLe: "2026-12-21T12:00:00Z" };
    const c = { id: "c", creeLe: "2026-12-21T12:00:00Z" };
    assert.deepEqual(triees([a, b, c]).map((r) => r.id), ["b", "c", "a"]);
  });

  it("n'accepte qu'un UUID dans ?nouvelle=", () => {
    assert.equal(lireNouvelle("6A1B2C3D-4E5F-4A6B-8C7D-9E0F1A2B3C4D"), "6a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d");
    assert.equal(lireNouvelle("abc"), null);
    assert.equal(lireNouvelle(["6a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d"]), null);
    assert.equal(lireNouvelle(undefined), null);
  });
});

describe("annonces des changements de statut", () => {
  const objet = objetDemande("RESUME", 2, "Le Gardien du phare");

  it("compose l'objet de la demande", () => {
    assert.equal(objet, "Demande de résumé du chapitre 2, « Le Gardien du phare »");
    assert.equal(objetDemande("AUDIO", 3, null), "Demande de version audio du chapitre 3");
  });

  it("n'annonce rien au premier rendu", () => {
    assert.deepEqual(annonces(null, [{ id: "a", statut: "en_cours", objet }]), []);
  });

  it("n'annonce que les statuts qui changent", () => {
    const avant = [
      { id: "a", statut: "en_attente", objet },
      { id: "b", statut: "en_cours", objet: "Demande de version audio du chapitre 1" },
      { id: "c", statut: "termine", objet: "Demande de résumé du chapitre 4" },
    ];
    const apres = [
      { id: "a", statut: "en_cours", objet },
      { id: "b", statut: "echec", objet: "Demande de version audio du chapitre 1" },
      { id: "c", statut: "termine", objet: "Demande de résumé du chapitre 4" },
      { id: "d", statut: "en_attente", objet: "Demande de résumé du chapitre 5" },
    ];
    assert.deepEqual(annonces(avant, apres), [
      "Demande de résumé du chapitre 2, « Le Gardien du phare » : en cours.",
      "Demande de version audio du chapitre 1 : en échec.",
    ]);
    assert.deepEqual(annonces(apres, apres), []);
  });
});

describe("date d'une demande", () => {
  it("écrit le jour et l'heure, avec des espaces insécables et un « h » minuscule", () => {
    // Par défaut, le fuseau de l'école (heure de Rabat, selon les données tz de Node).
    assert.deepEqual(dateDemande("2026-12-21T21:54:00Z"), dateDemande("2026-12-21T21:54:00Z", "Africa/Casablanca"));
    assert.deepEqual(dateDemande("2026-12-21T21:54:00Z", "Europe/Paris"), { jour: "21\u00a0déc.", heure: "22\u00a0h\u00a054" });
    assert.deepEqual(dateDemande("2026-12-21T21:54:00Z", "UTC"), { jour: "21\u00a0déc.", heure: "21\u00a0h\u00a054" });
    assert.deepEqual(dateDemande("2026-03-05T08:05:00Z", "UTC"), { jour: "5\u00a0mars", heure: "08\u00a0h\u00a005" });
  });

  it("rend null pour une date illisible", () => {
    assert.equal(dateDemande("hier"), null);
  });
});

describe("Idempotency-Key", () => {
  let serveur;
  let base;
  const recus = [];

  before(async () => {
    serveur = createServer((req, res) => {
      recus.push(req.headers);
      res.writeHead(202, { "content-type": "application/json" }).end(JSON.stringify(requete()));
    });
    await new Promise((ok) => serveur.listen(0, "127.0.0.1", ok));
    base = `http://127.0.0.1:${serveur.address().port}`;
  });
  after(() => new Promise((ok) => serveur.close(ok)));

  it("part dans l'en-tête, jamais dans le journal", async () => {
    const journal = [];
    const { statut } = await appelerJson({
      base,
      chemin: "/api/v1/requetes",
      methode: "POST",
      corps: { livreId: LIVRE, chapitre: 2, type: "RESUME" },
      entetes: { "idempotency-key": CLE },
      jeton: "jeton-essai",
      valider: estRequete,
      journal: (e) => journal.push(e),
    });
    assert.equal(statut, 202);
    assert.equal(recus.at(-1)["idempotency-key"], CLE);
    assert.equal(recus.at(-1).authorization, "Bearer jeton-essai");
    assert.ok(!JSON.stringify(journal).includes(CLE));
  });
});
