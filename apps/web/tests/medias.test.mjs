// Tests du relais audio (lib/medias/relais.ts) et du validateur de résultat, contre un
// serveur local qui imite GET /api/v1/medias/{mediaId} de la passerelle.
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { ENTETES_RELAYES, entetesRelayes, relayerMedia } from "../lib/medias/relais.ts";
import { estResultatDe } from "../lib/api/validation.ts";

const MEDIA = "65a1b2c3d4e5f60718293a4b";
const OCTETS = Buffer.alloc(1000, 7);

describe("relayerMedia", () => {
  let serveur;
  let base;
  const recus = [];
  let lent = null; // pour le test du flux : réponse envoyée en deux temps

  before(async () => {
    serveur = createServer((req, res) => {
      recus.push({ url: req.url, entetes: req.headers });
      if (req.url === `/api/v1/medias/${"f".repeat(24)}`) {
        res.writeHead(404, { "content-type": "application/problem+json" }).end('{"status":404}');
        return;
      }
      if (req.url === `/api/v1/medias/${"d".repeat(24)}`) {
        // Passerelle muette : aucun en-tête avant longtemps (délai, abandon).
        const minuterie = setTimeout(() => res.writeHead(200).end(), 2000);
        req.on("close", () => clearTimeout(minuterie));
        return;
      }
      if (req.url === `/api/v1/medias/${"e".repeat(24)}`) {
        // Flux : en-têtes et premier morceau tout de suite, le reste plus tard.
        res.writeHead(200, { "content-type": "audio/wav", "content-length": "8", "accept-ranges": "bytes" });
        res.write("debut");
        lent = () => res.end("fin");
        return;
      }
      res.setHeader("accept-ranges", "bytes");
      res.setHeader("content-type", "audio/wav");
      res.setHeader("x-interne", "a-ne-pas-relayer");
      res.setHeader("set-cookie", "piege=1");
      const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? "");
      if (!m) {
        res.setHeader("content-length", OCTETS.length);
        res.writeHead(200).end(OCTETS);
        return;
      }
      const debut = Number(m[1]);
      const fin = m[2] === "" ? OCTETS.length - 1 : Math.min(Number(m[2]), OCTETS.length - 1);
      if (debut >= OCTETS.length) {
        res.writeHead(416, { "content-range": `bytes */${OCTETS.length}`, "content-type": "application/problem+json" }).end("{}");
        return;
      }
      res.setHeader("content-range", `bytes ${debut}-${fin}/${OCTETS.length}`);
      res.setHeader("content-length", fin - debut + 1);
      res.writeHead(206).end(OCTETS.subarray(debut, fin + 1));
    });
    await new Promise((ok) => serveur.listen(0, "127.0.0.1", ok));
    base = `http://127.0.0.1:${serveur.address().port}`;
  });
  after(() => new Promise((ok) => serveur.close(ok)));

  const relayer = (options) => relayerMedia({ base, mediaId: MEDIA, jeton: "jeton-essai", plage: null, ...options });

  it("relaie tout le fichier (200), avec le jeton et sans Range", async () => {
    const r = await relayer({});
    assert.equal(r.status, 200);
    assert.equal(r.headers.get("content-type"), "audio/wav");
    assert.equal(r.headers.get("content-length"), "1000");
    assert.equal(r.headers.get("accept-ranges"), "bytes");
    assert.equal((await r.arrayBuffer()).byteLength, 1000);
    assert.equal(recus.at(-1).entetes.authorization, "Bearer jeton-essai");
    assert.equal(recus.at(-1).entetes.range, undefined);
  });

  it("relaie une plage (206) et son content-range : avance et retour", async () => {
    const r = await relayer({ plage: "bytes=500-599" });
    assert.equal(r.status, 206);
    assert.equal(recus.at(-1).entetes.range, "bytes=500-599");
    assert.equal(r.headers.get("content-range"), "bytes 500-599/1000");
    assert.equal(r.headers.get("content-length"), "100");
    assert.equal((await r.arrayBuffer()).byteLength, 100);
    const retour = await relayer({ plage: "bytes=0-" });
    assert.equal(retour.status, 206);
    assert.equal(retour.headers.get("content-range"), "bytes 0-999/1000");
    await retour.arrayBuffer();
  });

  it("relaie une plage impossible (416) avec content-range", async () => {
    const r = await relayer({ plage: "bytes=5000-" });
    assert.equal(r.status, 416);
    assert.equal(r.headers.get("content-range"), "bytes */1000");
    await r.arrayBuffer();
  });

  it("ne renvoie que les en-têtes du skill (et x-request-id)", async () => {
    const r = await relayer({});
    await r.arrayBuffer();
    assert.equal(r.headers.get("x-interne"), null);
    assert.equal(r.headers.get("set-cookie"), null);
    const noms = [...r.headers.keys()].sort();
    assert.deepEqual(noms, [...ENTETES_RELAYES, "x-request-id"].filter((n) => n !== "content-range").sort());
    const seuls = entetesRelayes(new Headers({ "content-type": "audio/wav", server: "x" }), "r-1");
    assert.deepEqual([...seuls.keys()].sort(), ["content-type", "x-request-id"]);
  });

  it("répond 404 à un identifiant mal formé, sans appel", async () => {
    const avant = recus.length;
    for (const id of ["abc", `${MEDIA}0`, "65a1b2c3d4e5f60718293a4g", "../auth/moi"]) {
      const r = await relayer({ mediaId: id });
      assert.equal(r.status, 404, id);
      assert.match(r.headers.get("content-type"), /problem\+json/);
    }
    assert.equal(recus.length, avant);
  });

  it("répond 401 sans session, sans appel", async () => {
    const avant = recus.length;
    const r = await relayer({ jeton: undefined });
    assert.equal(r.status, 401);
    assert.match(r.headers.get("content-type"), /problem\+json/);
    assert.equal(recus.length, avant);
  });

  it("relaie le 404 d'un média inconnu", async () => {
    const r = await relayer({ mediaId: "f".repeat(24) });
    assert.equal(r.status, 404);
    await r.arrayBuffer();
  });

  it("ignore un en-tête Range mal formé", async () => {
    const r = await relayer({ plage: "lignes=1-2" });
    assert.equal(r.status, 200);
    assert.equal(recus.at(-1).entetes.range, undefined);
    await r.arrayBuffer();
  });

  it("transmet le corps en flux, avant la fin de l'envoi en amont", async () => {
    const r = await relayer({ mediaId: "e".repeat(24), delaiMs: 200 });
    assert.equal(r.status, 200);
    const lecteur = r.body.getReader();
    const premier = await lecteur.read();
    assert.equal(Buffer.from(premier.value).toString(), "debut");
    // Le délai (200 ms) ne coupe pas un flux dont les en-têtes sont arrivés.
    await new Promise((ok) => setTimeout(ok, 350));
    lent();
    let reste = "";
    for (let m = await lecteur.read(); !m.done; m = await lecteur.read()) reste += Buffer.from(m.value).toString();
    assert.equal(reste, "fin");
  });

  it("ne journalise ni le jeton ni l'identifiant du média", async () => {
    const journal = [];
    const r = await relayer({ plage: "bytes=0-9", journal: (e) => journal.push(e) });
    await r.arrayBuffer();
    assert.equal(journal.length, 1);
    assert.equal(journal[0].statut, 206);
    assert.equal(journal[0].plage, "bytes=0-9");
    assert.ok(!JSON.stringify(journal).includes("jeton-essai"));
  });

  it("répond 504 (Problem Details) quand les en-têtes tardent au-delà du délai", async () => {
    const journal = [];
    const debut = performance.now();
    const r = await relayer({ mediaId: "d".repeat(24), delaiMs: 150, requestId: "11111111-2222-4333-8444-555555555555", journal: (e) => journal.push(e) });
    assert.equal(r.status, 504);
    assert.ok(performance.now() - debut < 1500, "le délai coupe l'attente");
    assert.match(r.headers.get("content-type"), /problem\+json/);
    assert.equal(r.headers.get("x-request-id"), "11111111-2222-4333-8444-555555555555");
    assert.equal((await r.json()).status, 504);
    assert.deepEqual([journal[0].niveau, journal[0].statut, journal[0].genre], ["erreur", null, "delai"]);
  });

  it("répond 499, avec le x-request-id, quand le navigateur abandonne", async () => {
    const journal = [];
    const navigateur = new AbortController();
    setTimeout(() => navigateur.abort(), 100);
    const r = await relayer({ mediaId: "d".repeat(24), delaiMs: 5000, signal: navigateur.signal, requestId: "11111111-2222-4333-8444-555555555555", journal: (e) => journal.push(e) });
    assert.equal(r.status, 499);
    assert.equal(r.headers.get("x-request-id"), "11111111-2222-4333-8444-555555555555");
    assert.equal(r.body, null);
    assert.deepEqual([journal[0].niveau, journal[0].statut, journal[0].genre], ["info", null, "abandon"]);
  });

  it("répond 502 quand la passerelle est injoignable", async () => {
    const r = await relayerMedia({ base: "http://127.0.0.1:1", mediaId: MEDIA, jeton: "j", plage: null });
    assert.equal(r.status, 502);
  });
});

describe("estResultatDe", () => {
  const requete = {
    id: "6a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d",
    resultatId: "65a1b2c3d4e5f60718293a4b",
    livreId: "3f2b8c1e-4d5a-4b6c-8e7f-9a0b1c2d3e4f",
    chapitre: 2,
    type: "RESUME",
  };
  const resultat = (champs = {}) => ({
    id: requete.resultatId,
    requeteId: requete.id,
    livreId: requete.livreId,
    chapitre: 2,
    type: "RESUME",
    texte: "Une phrase.",
    creeLe: "2026-12-21T22:00:00Z",
    ...champs,
  });

  it("accepte le résultat de cette demande", () => {
    assert.ok(estResultatDe(requete)(resultat()));
    assert.ok(estResultatDe(requete)(resultat({ id: requete.resultatId.toUpperCase() })));
    const audio = { ...requete, type: "AUDIO" };
    assert.ok(estResultatDe(audio)(resultat({ type: "AUDIO", texte: undefined, mediaId: "0123456789abcdef01234567" })));
  });

  it("refuse le résultat d'une autre demande ou hors contrat", () => {
    const valide = estResultatDe(requete);
    assert.ok(!valide(resultat({ id: "0123456789abcdef01234567" })));
    assert.ok(!valide(resultat({ requeteId: "11111111-2222-4333-8444-555555555555" })));
    assert.ok(!valide(resultat({ chapitre: 3 })));
    assert.ok(!valide(resultat({ type: "AUDIO" })));
    assert.ok(!valide(resultat({ texte: undefined })));
    const audio = estResultatDe({ ...requete, type: "AUDIO" });
    assert.ok(!audio(resultat({ type: "AUDIO", mediaId: "court" })));
    assert.ok(!valide(null));
  });
});
