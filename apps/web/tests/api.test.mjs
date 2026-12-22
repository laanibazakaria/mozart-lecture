// Tests de la couche d'accès à l'API (lib/api) : erreurs, validation, transport.
// Le transport est testé contre un vrai serveur HTTP local, sans la passerelle.
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import {
  ErreurApi,
  erreurDepuisEchec,
  erreurDepuisReponse,
  genreDuStatut,
  lireProblemDetails,
} from "../lib/api/erreur-api.ts";
import { appelerJson, estIdentifiantRequete, niveauEchec } from "../lib/api/http.ts";
import {
  estChapitre,
  estChapitreTexte,
  estChapitreTexteDe,
  estListe,
  estLivre,
  estPage,
  estSession,
  estUtilisateur,
  estUuid,
} from "../lib/api/validation.ts";

const toutObjet = (d) => typeof d === "object" && d !== null;
const livre = {
  id: "0b6f2c1e-6d3a-4c1f-9a51-2f4a0e3c9b10",
  titre: "Le Gardien du phare",
  auteur: "Hélène Marceau",
  annee: 2026,
  langue: "fr",
  resume: null,
  statut: "disponible",
  nbChapitres: 3,
  nbMots: 1200,
  creeLe: "2026-12-01T10:00:00.000Z",
  majLe: "2026-12-01T10:00:00.000Z",
};

describe("erreurs de l'API", () => {
  it("associe un genre à chaque statut du contrat", () => {
    const attendus = {
      400: "requete-invalide",
      401: "non-connecte",
      403: "interdit",
      404: "introuvable",
      409: "conflit",
      413: "trop-volumineux",
      416: "plage-invalide",
      429: "trop-de-requetes",
      500: "passerelle",
      503: "passerelle",
      418: "passerelle",
    };
    for (const [statut, genre] of Object.entries(attendus)) {
      assert.equal(genreDuStatut(Number(statut)), genre, `statut ${statut}`);
    }
  });

  it("lit un Problem Details en ignorant les champs mal typés", () => {
    assert.deepEqual(
      lireProblemDetails({ type: "about:blank", title: "Bad Request", status: 400, detail: 7 }),
      { type: "about:blank", title: "Bad Request", status: 400 },
    );
    assert.equal(lireProblemDetails("texte"), null);
    assert.equal(lireProblemDetails(null), null);
    assert.equal(lireProblemDetails([]), null);
  });

  it("construit l'erreur d'une réponse Problem Details", async () => {
    const reponse = new Response(
      JSON.stringify({ title: "Bad Request", status: 400, detail: "« page » invalide." }),
      { status: 400, headers: { "content-type": "application/problem+json" } },
    );
    const erreur = await erreurDepuisReponse(reponse, "req-1");
    assert.ok(erreur instanceof ErreurApi);
    assert.equal(erreur.genre, "requete-invalide");
    assert.equal(erreur.statut, 400);
    assert.equal(erreur.detail, "« page » invalide.");
    assert.equal(erreur.requestId, "req-1");
    assert.equal(erreur.reessayable, false);
  });

  it("garde le statut d'une réponse d'erreur sans corps lisible", async () => {
    const illisible = new Response("{", {
      status: 502,
      headers: { "content-type": "application/problem+json" },
    });
    const erreur = await erreurDepuisReponse(illisible, "req-2");
    assert.equal(erreur.genre, "passerelle");
    assert.equal(erreur.detail, null);
    assert.equal(erreur.reessayable, true);
  });

  it("distingue délai dépassé, passerelle injoignable et corps illisible", () => {
    const delai = erreurDepuisEchec(new DOMException("trop long", "TimeoutError"), "r");
    assert.equal(delai.genre, "delai");
    assert.equal(delai.statut, null);
    const reseau = erreurDepuisEchec(new TypeError("fetch failed"), "r");
    assert.equal(reseau.genre, "injoignable");
    const json = erreurDepuisEchec(new SyntaxError("Unexpected end of JSON input"), "r");
    assert.equal(json.genre, "reponse-invalide");
    const deja = new ErreurApi({ genre: "introuvable", statut: 404, detail: null, requestId: "r" });
    assert.equal(erreurDepuisEchec(deja, "autre"), deja);
  });

  it("donne un message en français, sans détail technique, pour chaque genre", () => {
    const genres = [
      "requete-invalide", "non-connecte", "interdit", "introuvable", "conflit",
      "trop-volumineux", "plage-invalide", "trop-de-requetes", "passerelle", "delai",
      "injoignable", "reponse-invalide",
    ];
    for (const genre of genres) {
      const erreur = new ErreurApi({ genre, statut: null, detail: "ECONNREFUSED", requestId: "r" });
      const message = erreur.messageUtilisateur;
      assert.ok(message.length > 10, genre);
      assert.doesNotMatch(message, /ECONNREFUSED|HTTP|\d{3}|!|'/, genre);
    }
  });
});

describe("validation des réponses", () => {
  it("reconnaît un livre et une page de livres conformes au contrat", () => {
    assert.ok(estLivre(livre));
    assert.ok(estPage({ elements: [livre], total: 1, page: 1, taille: 12 }, estLivre));
    assert.ok(estPage({ elements: [], total: 0, page: 1, taille: 12 }, estLivre));
  });

  it("refuse une réponse hors contrat", () => {
    assert.equal(estLivre({ ...livre, titre: undefined }), false);
    assert.equal(estLivre({ ...livre, statut: "archive" }), false);
    assert.equal(estLivre({ ...livre, annee: "2026" }), false);
    assert.equal(estPage({ elements: [livre], total: "1", page: 1, taille: 12 }, estLivre), false);
    assert.equal(estPage({ elements: [{}], total: 1, page: 1, taille: 12 }, estLivre), false);
    assert.equal(estPage({ elements: [], total: 0, page: 0, taille: 12 }, estLivre), false);
    assert.equal(estPage({ elements: [], total: -1, page: 1, taille: 12 }, estLivre), false);
    assert.equal(estLivre({ ...livre, nbChapitres: 1.5 }), false);
    assert.equal(estPage([], estLivre), false);
  });

  it("reconnaît des chapitres et le texte d'un chapitre conformes au contrat", () => {
    const chapitre = { numero: 1, titre: "La tempête", nbMots: 62 };
    assert.ok(estChapitre(chapitre));
    assert.ok(estListe([chapitre, { ...chapitre, numero: 2 }], estChapitre));
    assert.ok(estListe([], estChapitre));
    assert.ok(estChapitreTexte({ ...chapitre, livreId: livre.id, texte: "Le vent se leva." }));
  });

  it("refuse des chapitres hors contrat", () => {
    const chapitre = { numero: 1, titre: "La tempête", nbMots: 62 };
    assert.equal(estChapitre({ ...chapitre, numero: 0 }), false);
    assert.equal(estChapitre({ ...chapitre, numero: "1" }), false);
    assert.equal(estChapitre({ ...chapitre, titre: null }), false);
    assert.equal(estChapitre({ ...chapitre, nbMots: -1 }), false);
    assert.equal(estListe({ elements: [] }, estChapitre), false);
    assert.equal(estListe([chapitre, {}], estChapitre), false);
    assert.equal(estChapitreTexte(chapitre), false);
    assert.equal(estChapitreTexte({ ...chapitre, livreId: livre.id, texte: 42 }), false);
    assert.equal(estChapitreTexte(null), false);
  });

  it("refuse le texte d'un autre livre ou d'un autre chapitre que celui demandé", () => {
    const texte = { numero: 3, titre: "Le cadastre", nbMots: 80, livreId: livre.id, texte: "…" };
    const valider = estChapitreTexteDe(livre.id, 3);
    assert.ok(valider(texte));
    assert.ok(valider({ ...texte, livreId: livre.id.toUpperCase() }), "casse de l'UUID indifférente");
    assert.equal(valider({ ...texte, numero: 4 }), false);
    assert.equal(valider({ ...texte, livreId: "00000000-0000-4000-8000-000000000000" }), false);
    assert.equal(valider({ ...texte, texte: 42 }), false);
    assert.equal(valider(null), false);
  });

  it("reconnaît un identifiant UUID, et rien d'autre", () => {
    assert.ok(estUuid(livre.id));
    assert.ok(estUuid(livre.id.toUpperCase()));
    for (const v of ["", "abc", "0b6f2c1e-6d3a-4c1f-9a51", `${livre.id}/chapitres`, "../livres", null, undefined]) {
      assert.equal(estUuid(v), false, String(v));
    }
  });
});

describe("transport vers la passerelle", () => {
  let serveur;
  let base;
  const recus = [];

  before(async () => {
    serveur = createServer((req, res) => {
      const url = new URL(req.url, "http://local");
      recus.push({ url, entetes: req.headers });
      const envoyer = (statut, type, corps, entetes = {}) => {
        res.writeHead(statut, { "content-type": type, ...entetes });
        res.end(corps);
      };
      const idRecu = req.headers["x-request-id"];
      switch (url.pathname) {
        case "/ok":
          return envoyer(200, "application/json", JSON.stringify({ ok: true }), {
            "x-request-id": idRecu,
          });
        case "/remplace":
          return envoyer(200, "application/json", "{}", { "x-request-id": "passerelle-42" });
        case "/probleme":
          return envoyer(400, "application/problem+json", JSON.stringify({
            type: "about:blank", title: "Bad Request", status: 400, detail: "« taille » invalide.",
          }));
        case "/panne":
          return envoyer(503, "text/plain", "indisponible");
        case "/illisible":
          return envoyer(200, "application/json", "{");
        case "/lent":
          return void setTimeout(() => envoyer(200, "application/json", "{}"), 400);
        case "/multipart": {
          // Relit le corps reçu comme le ferait la passerelle : le champ « fichier ».
          const morceaux = [];
          req.on("data", (m) => morceaux.push(m));
          return void req.on("end", async () => {
            const corps = Buffer.concat(morceaux);
            const lu = await new Response(corps, { headers: { "content-type": req.headers["content-type"] } }).formData();
            const fichier = lu.get("fichier");
            envoyer(202, "application/json", JSON.stringify({
              methode: req.method, nom: fichier.name, texte: await fichier.text(), champs: [...lu.keys()],
            }));
          });
        }
        default:
          return envoyer(404, "application/problem+json", "{}");
      }
    });
    await new Promise((ok) => serveur.listen(0, "127.0.0.1", ok));
    base = `http://127.0.0.1:${serveur.address().port}`;
  });

  after(() => {
    serveur.closeAllConnections();
    serveur.close();
  });

  it("renvoie le JSON, propage x-request-id et les paramètres", async () => {
    const journal = [];
    const reponse = await appelerJson({
      valider: toutObjet,
      base,
      chemin: "/ok",
      parametres: new URLSearchParams({ q: "phare et île", langue: "fr" }),
      requestId: "essai_1-a",
      journal: (e) => journal.push(e),
    });
    assert.deepEqual(reponse, { donnees: { ok: true }, statut: 200, requestId: "essai_1-a" });
    const requete = recus.at(-1);
    assert.equal(requete.entetes["x-request-id"], "essai_1-a");
    assert.equal(requete.url.searchParams.get("q"), "phare et île");
    assert.equal(requete.entetes.authorization, undefined);
    assert.equal(journal.length, 1);
    assert.equal(journal[0].niveau, "info");
    assert.equal(journal[0].requestId, "essai_1-a");
    assert.equal(journal[0].chemin, "/ok");
  });

  it("envoie un PUT multipart avec le champ « fichier », la frontière posée par fetch", async () => {
    const formulaire = new FormData();
    formulaire.append("fichier", new Blob(["## Un\nTexte."], { type: "text/plain" }), "livre.txt");
    const journal = [];
    const { donnees, statut } = await appelerJson({
      valider: toutObjet,
      base,
      chemin: "/multipart",
      methode: "PUT",
      formulaire,
      jeton: "jeton-essai",
      journal: (e) => journal.push(e),
    });
    assert.equal(statut, 202);
    assert.deepEqual(donnees, { methode: "PUT", nom: "livre.txt", texte: "## Un\nTexte.", champs: ["fichier"] });
    const entetes = recus.at(-1).entetes;
    assert.match(entetes["content-type"], /^multipart\/form-data; boundary=/);
    assert.equal(entetes.authorization, "Bearer jeton-essai");
    // Le journal ne garde ni le corps ni le jeton.
    assert.doesNotMatch(JSON.stringify(journal), /Texte|jeton-essai|livre\.txt/);
    assert.equal(journal[0].methode, "PUT");
  });

  it("refuse un corps JSON et un formulaire à la fois", async () => {
    await assert.rejects(
      appelerJson({ valider: toutObjet, base, chemin: "/ok", corps: {}, formulaire: new FormData() }),
      TypeError,
    );
  });

  it("crée un x-request-id quand il manque ou qu'il est invalide", async () => {
    await appelerJson({ valider: toutObjet, base, chemin: "/ok", requestId: "pas valide !" });
    const id = recus.at(-1).entetes["x-request-id"];
    assert.ok(estIdentifiantRequete(id));
    assert.notEqual(id, "pas valide !");
    assert.equal(estIdentifiantRequete("x".repeat(129)), false);
  });

  it("garde l'identifiant renvoyé par la passerelle et transmet le jeton", async () => {
    const reponse = await appelerJson({ valider: toutObjet, base, chemin: "/remplace", jeton: "jeton-essai" });
    assert.equal(reponse.requestId, "passerelle-42");
    assert.equal(recus.at(-1).entetes.authorization, "Bearer jeton-essai");
  });

  it("lève une ErreurApi pour un Problem Details", async () => {
    const journal = [];
    await assert.rejects(
      appelerJson({ valider: toutObjet, base, chemin: "/probleme", requestId: "r-400", journal: (e) => journal.push(e) }),
      (e) =>
        e instanceof ErreurApi &&
        e.genre === "requete-invalide" &&
        e.statut === 400 &&
        e.detail === "« taille » invalide." &&
        e.requestId === "r-400",
    );
    assert.equal(journal[0].niveau, "info");
    assert.equal(journal[0].statut, 400);
    assert.equal(journal[0].genre, "requete-invalide");
  });

  it("journalise une réponse 4xx en « info », une panne en « erreur »", async () => {
    const niveaux = {};
    for (const [chemin, options] of [
      ["/probleme", {}],
      ["/inconnu", {}],
      ["/panne", {}],
      ["/illisible", {}],
      ["/lent", { delaiMs: 100 }],
      ["/ok", { valider: (d) => Array.isArray(d) }],
    ]) {
      const journal = [];
      await assert.rejects(
        appelerJson({ valider: toutObjet, base, chemin, ...options, journal: (e) => journal.push(e) }),
      );
      assert.equal(journal.length, 1, chemin);
      niveaux[chemin] = journal[0].niveau;
    }
    assert.deepEqual(niveaux, {
      "/probleme": "info", // 400
      "/inconnu": "info", // 404
      "/panne": "erreur", // 503
      "/illisible": "erreur", // corps illisible
      "/lent": "erreur", // délai dépassé
      "/ok": "erreur", // réponse hors contrat
    });
    const sans = (statut, genre) => new ErreurApi({ genre, statut, detail: null, requestId: "r" });
    assert.equal(niveauEchec(sans(401, "non-connecte")), "info");
    assert.equal(niveauEchec(sans(429, "trop-de-requetes")), "info");
    assert.equal(niveauEchec(sans(500, "passerelle")), "erreur");
    assert.equal(niveauEchec(sans(null, "injoignable")), "erreur");
  });

  it("lève une ErreurApi pour une panne, un corps illisible ou une réponse trop lente", async () => {
    await assert.rejects(appelerJson({ valider: toutObjet, base, chemin: "/panne" }), { genre: "passerelle", statut: 503 });
    await assert.rejects(appelerJson({ valider: toutObjet, base, chemin: "/illisible" }), {
      genre: "reponse-invalide",
      statut: null,
    });
    await assert.rejects(appelerJson({ valider: toutObjet, base, chemin: "/lent", delaiMs: 100 }), { genre: "delai" });
  });

  it("lève une ErreurApi pour un corps hors contrat, avec une seule ligne de journal", async () => {
    const journal = [];
    await assert.rejects(
      appelerJson({
        base,
        chemin: "/lent",
        valider: (d) => Array.isArray(d),
        journal: (e) => journal.push(e),
      }),
      (e) => e instanceof ErreurApi && e.genre === "reponse-invalide" && e.statut === 200,
    );
    assert.equal(journal.length, 1);
    assert.equal(journal[0].niveau, "erreur");
    assert.equal(journal[0].statut, 200);
    assert.equal(journal[0].genre, "reponse-invalide");
    assert.ok(journal[0].dureeMs >= 300, `durée mesurée : ${journal[0].dureeMs} ms`);
  });

  it("lève une ErreurApi quand la passerelle est injoignable", async () => {
    const ferme = createServer();
    await new Promise((ok) => ferme.listen(0, "127.0.0.1", ok));
    const port = ferme.address().port;
    await new Promise((ok) => ferme.close(ok));
    await assert.rejects(appelerJson({ valider: toutObjet, base: `http://127.0.0.1:${port}`, chemin: "/ok" }), {
      genre: "injoignable",
      statut: null,
    });
  });
});

describe("transport : POST des identifiants", () => {
  let serveur;
  let base;
  const recus = [];

  before(async () => {
    serveur = createServer((req, res) => {
      let brut = "";
      req.setEncoding("utf8");
      req.on("data", (morceau) => (brut += morceau));
      req.on("end", () => {
        recus.push({ methode: req.method, chemin: req.url, entetes: req.headers, corps: brut });
        if (req.url === "/refus") {
          res.writeHead(401, { "content-type": "application/problem+json" });
          return res.end(JSON.stringify({ status: 401, detail: "Adresse ou mot de passe incorrect." }));
        }
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ ok: true }));
      });
    });
    await new Promise((ok) => serveur.listen(0, "127.0.0.1", ok));
    base = `http://127.0.0.1:${serveur.address().port}`;
  });

  after(() => {
    serveur.closeAllConnections();
    serveur.close();
  });

  const identifiants = { email: "lecteur@exemple.fr", motDePasse: "secret-de-test-123" };

  it("envoie le corps en JSON par POST", async () => {
    await appelerJson({ valider: toutObjet, base, chemin: "/connexion", methode: "POST", corps: identifiants });
    const requete = recus.at(-1);
    assert.equal(requete.methode, "POST");
    assert.equal(requete.entetes["content-type"], "application/json");
    assert.deepEqual(JSON.parse(requete.corps), identifiants);
  });

  it("GET par défaut, sans corps ni content-type", async () => {
    await appelerJson({ valider: toutObjet, base, chemin: "/rien" });
    const requete = recus.at(-1);
    assert.equal(requete.methode, "GET");
    assert.equal(requete.corps, "");
    assert.equal(requete.entetes["content-type"], undefined);
  });

  it("ne journalise ni le corps, ni le mot de passe, ni le jeton, en succès comme en échec", async () => {
    const journal = [];
    await appelerJson({
      valider: toutObjet, base, chemin: "/connexion", methode: "POST", corps: identifiants,
      jeton: "jeton-tres-secret", journal: (e) => journal.push(e),
    });
    await assert.rejects(
      appelerJson({
        valider: toutObjet, base, chemin: "/refus", methode: "POST", corps: identifiants,
        journal: (e) => journal.push(e),
      }),
      { genre: "non-connecte", statut: 401 },
    );
    assert.equal(journal.length, 2);
    assert.equal(journal[0].methode, "POST");
    assert.equal(journal[1].niveau, "info");
    const texte = JSON.stringify(journal);
    for (const secret of ["secret-de-test-123", "lecteur@exemple.fr", "jeton-tres-secret", "corps"]) {
      assert.equal(texte.includes(secret), false, secret);
    }
  });
});

describe("validation de la session", () => {
  const utilisateur = { id: "u1", email: "a@exemple.fr", nom: "Ada", role: "etudiant" };

  it("accepte un utilisateur du contrat, étudiant ou enseignant", () => {
    assert.equal(estUtilisateur(utilisateur), true);
    assert.equal(estUtilisateur({ ...utilisateur, role: "enseignant" }), true);
  });

  it("refuse un rôle inconnu ou un champ manquant", () => {
    assert.equal(estUtilisateur({ ...utilisateur, role: "admin" }), false);
    assert.equal(estUtilisateur({ id: "u1", email: "a@exemple.fr", role: "etudiant" }), false);
    assert.equal(estUtilisateur(null), false);
  });

  it("accepte une Session et refuse un jeton vide ou une durée invalide", () => {
    const session = { jeton: "a.b.c", expireDans: 3600, utilisateur };
    assert.equal(estSession(session), true);
    assert.equal(estSession({ ...session, jeton: "" }), false);
    assert.equal(estSession({ ...session, expireDans: 0 }), false);
    assert.equal(estSession({ ...session, expireDans: 1.5 }), false);
    assert.equal(estSession({ ...session, utilisateur: { ...utilisateur, role: "x" } }), false);
  });
});
