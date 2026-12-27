import { randomUUID } from 'node:crypto';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Logger } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import {
  REGLAGES_PAR_DEFAUT,
  REGLAGES_SYNTHESE,
  Synthese,
  type ReglagesSynthese,
} from '../src/audio/synthese.js';
import { avecIdRequete } from '../src/commun/contexte-requete.js';
import { lireConfiguration } from '../src/config.js';
import {
  DELAIS_CONTENU,
  DELAIS_PAR_DEFAUT,
} from '../src/contenu/client-contenu.js';
import type { Demande, TypeRequete } from '../src/contrats/traitement.js';
import { resumer } from '../src/resume/resume.js';
import { MESSAGES, PannePassagere } from '../src/traitement/erreurs.js';
import { TraitementModule } from '../src/traitement/traitement.module.js';
import {
  ATTENDRE,
  TraitementService,
} from '../src/traitement/traitement.service.js';
import { FauxContenu, type Panne } from './faux-contenu.js';

const LIVRE = '6f1c2b9e-4a8d-4f61-9a55-2f4f1d3c8e10';
const TEXTE = 'Le train part. Le train du matin roule vers le port. Fin.';
const LECTURE = `/internal/livres/${LIVRE}/chapitres/2`;
const DELAI_MS = 250;

const demande = (type: TypeRequete = 'RESUME'): Demande => ({
  requeteId: randomUUID(),
  livreId: LIVRE,
  chapitre: 2,
  type,
});

describe('traitement d’une demande, sans Kafka', () => {
  let contenu: FauxContenu;
  let module: TestingModule;
  let service: TraitementService;
  let synthese: Synthese;
  let temporaire: string;
  const attentes: number[] = [];
  /** Modifiable d'un test à l'autre : le service garde la même référence. */
  const reglages: {
    -readonly [C in keyof ReglagesSynthese]: ReglagesSynthese[C];
  } = { ...REGLAGES_PAR_DEFAUT };
  const journal: string[] = [];

  const faux = (mode: string): ReglagesSynthese['commande'] => [
    process.execPath,
    join(import.meta.dirname, 'faux-espeak.mjs'),
    mode,
  ];

  beforeAll(async () => {
    // Les dossiers temporaires du service vont dans un dossier à part : on peut les compter.
    temporaire = await mkdtemp(join(tmpdir(), 'test-traitement-'));
    for (const nom of ['TMPDIR', 'TEMP', 'TMP']) vi.stubEnv(nom, temporaire);
    contenu = new FauxContenu();
    const adresse = await contenu.demarrer();
    module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          validate: () => lireConfiguration({ CONTENU_URL: adresse }),
        }),
        TraitementModule,
      ],
    })
      .overrideProvider(ATTENDRE)
      .useValue((ms: number) => {
        attentes.push(ms);
        return Promise.resolve();
      })
      .overrideProvider(DELAIS_CONTENU)
      .useValue({ appelMs: DELAI_MS, audioMs: DELAI_MS * 2 })
      .overrideProvider(REGLAGES_SYNTHESE)
      .useValue(reglages)
      .compile();
    service = module.get(TraitementService);
    synthese = module.get(Synthese);
  });

  beforeEach(() => {
    Object.assign(reglages, { commande: faux('normal'), delaiMs: 20_000 });
    attentes.length = 0;
    journal.length = 0;
    contenu.recus = [];
    contenu.statuts = [];
    contenu.pannes = [];
    contenu.apres = undefined;
    contenu.perdreReponse = false;
    contenu.corpsImpose = undefined;
    contenu.resultats.clear();
    contenu.chapitres.clear();
    contenu.chapitres.set(LECTURE, TEXTE);
    for (const niveau of ['log', 'warn', 'error'] as const) {
      vi.spyOn(Logger.prototype, niveau).mockImplementation((m: unknown) => {
        journal.push(`${niveau} ${String(m)}`);
      });
    }
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    expect(await readdir(temporaire)).toEqual([]);
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await module.close();
    contenu.arreter();
    await rm(temporaire, { recursive: true, force: true });
  });

  const chemins = () => contenu.recus.map((r) => `${r.methode} ${r.chemin}`);

  it('a les délais du plan par défaut', () => {
    expect(DELAIS_PAR_DEFAUT).toEqual({ appelMs: 3000, audioMs: 10_000 });
    expect(REGLAGES_PAR_DEFAUT).toEqual({
      commande: ['espeak-ng'],
      delaiMs: 60_000,
    });
  });

  it('résume un chapitre et enregistre le résultat', async () => {
    const d = demande();
    const issue = await avecIdRequete(['suivi-7'], () => service.traiter(d));
    expect(issue).toEqual({
      statut: 'termine',
      resultatId: contenu.resultats.get(d.requeteId)?.resultatId,
      mediaId: null,
    });
    expect(chemins()).toEqual([`GET ${LECTURE}`, 'POST /internal/resultats']);
    expect(contenu.recus.map((r) => r.xRequestId)).toEqual([
      'suivi-7',
      'suivi-7',
    ]);
    expect(contenu.recus[1].type).toBe('application/json');
    expect(JSON.parse(contenu.recus[1].corps.toString())).toEqual({
      requeteId: d.requeteId,
      livreId: LIVRE,
      chapitre: 2,
      type: 'RESUME',
      texte: resumer(TEXTE),
    });
    // DELAI_TRAITEMENT_MS, avant tout le reste.
    expect(attentes).toEqual([2000]);
  });

  it.each<TypeRequete>(['RESUME', 'AUDIO'])(
    'rend le même résultat pour une demande %s traitée deux fois',
    async (type) => {
      const d = demande(type);
      const premiere = await service.traiter(d);
      expect(premiere.statut).toBe('termine');
      expect(await service.traiter(d)).toEqual(premiere);
      expect(contenu.statuts).toEqual([200, 201, 200, 200]);
      expect(contenu.resultats.size).toBe(1);
    },
  );

  it('ne crée qu’un résultat si la réponse de contenu se perd', async () => {
    const d = demande();
    const lire = contenu.chapitres.get.bind(contenu.chapitres);
    // La première réponse perdue est celle du POST, pas celle de la lecture.
    vi.spyOn(contenu.chapitres, 'get').mockImplementation((cle) => {
      setImmediate(() => {
        contenu.perdreReponse = true;
      });
      return lire(cle);
    });
    expect(await service.traiter(d)).toMatchObject({ statut: 'termine' });
    expect(chemins()).toHaveLength(3);
    expect(contenu.statuts).toEqual([200, 200]);
    expect(contenu.resultats.size).toBe(1);
  });

  it.each<Panne>([500, 503, 'coupe', 'muet', 'corps-muet'])(
    'reprend après 1, 2 et 4 s quand contenu a une panne (%s), puis réussit',
    async (panne) => {
      contenu.pannes = [panne, panne, panne];
      const issue = await avecIdRequete(['suivi-8'], () =>
        service.traiter(demande()),
      );
      expect(issue).toMatchObject({ statut: 'termine' });
      expect(attentes).toEqual([2000, 1000, 2000, 4000]);
      expect(contenu.recus).toHaveLength(5);
      expect(new Set(contenu.recus.map((r) => r.xRequestId))).toEqual(
        new Set(['suivi-8']),
      );
    },
  );

  it('abandonne après un essai et trois reprises', async () => {
    contenu.apres = 503;
    expect(await service.traiter(demande())).toEqual({
      statut: 'echec',
      erreur: MESSAGES.indisponible,
    });
    expect(chemins()).toEqual(Array(4).fill(`GET ${LECTURE}`));
    expect(journal.at(-1)).toMatch(/^error .*503, après 3 reprises$/);
  });

  it('ne reste pas bloqué par un service muet', async () => {
    contenu.apres = 'muet';
    const debut = performance.now();
    expect(await service.traiter(demande())).toMatchObject({
      statut: 'echec',
      erreur: MESSAGES.indisponible,
    });
    expect(performance.now() - debut).toBeLessThan(DELAI_MS * 4 + 2000);
    expect(journal.join('\n')).toContain(`pas de réponse en ${DELAI_MS} ms`);
  });

  it.each([
    ['introuvable', undefined, MESSAGES.chapitreIntrouvable],
    ['vide', '', MESSAGES.chapitreVide],
    ['fait d’espaces', ' \n\t ', MESSAGES.chapitreVide],
  ])('échoue tout de suite pour un chapitre %s', async (_, texte, erreur) => {
    if (texte === undefined) contenu.chapitres.clear();
    else contenu.chapitres.set(LECTURE, texte);
    for (const type of ['RESUME', 'AUDIO'] as const) {
      expect(await service.traiter(demande(type))).toEqual({
        statut: 'echec',
        erreur,
      });
    }
    expect(chemins()).toEqual(Array(2).fill(`GET ${LECTURE}`));
    expect(attentes).toEqual([2000, 2000]);
  });

  it.each([400, 413])('ne reprend pas un refus de contenu (%i)', async (s) => {
    contenu.apres = s;
    expect(await service.traiter(demande())).toEqual({
      statut: 'echec',
      erreur: MESSAGES.interne,
    });
    expect(contenu.recus).toHaveLength(1);
  });

  it.each([
    '<html>',
    'null',
    '{}',
    '{"texte":3}',
    `{"texte":"${TEXTE}","resultatId":"x"}`,
    `{"texte":"${TEXTE}","resultatId":"675A1F0C9B3E4A2D1C0B9A87"}`,
  ])('refuse une réponse hors contrat : %s', async (corps) => {
    contenu.corpsImpose = corps;
    expect(await service.traiter(demande())).toEqual({
      statut: 'echec',
      erreur: MESSAGES.interne,
    });
    expect(journal.at(-1)).toContain('réponse de contenu hors contrat');
    expect(journal.join('\n')).not.toContain('Le train');
  });

  it('refuse un audio enregistré sans mediaId', async () => {
    contenu.corpsImpose = `{"texte":"${TEXTE}","resultatId":"675a1f0c9b3e4a2d1c0b9a87"}`;
    expect(await service.traiter(demande('AUDIO'))).toEqual({
      statut: 'echec',
      erreur: MESSAGES.interne,
    });
  });

  it('transforme un défaut du service en échec, sans rien en dire à l’étudiant', async () => {
    vi.spyOn(contenu.chapitres, 'get');
    vi.spyOn(synthese, 'synthetiser').mockRejectedValue(
      new TypeError('x is undefined'),
    );
    expect(await service.traiter(demande('AUDIO'))).toEqual({
      statut: 'echec',
      erreur: MESSAGES.interne,
    });
    expect(journal.at(-1)).toContain('x is undefined');
  });

  describe('audio', () => {
    it('envoie le WAV en multipart, avec les champs du contrat', async () => {
      // \u0001 commande espeak-ng ; « ; ls » serait dangereux dans un shell.
      contenu.chapitres.set(LECTURE, 'Été\u0001 ; ls "$HOME" & œuvre.\nFin.');
      const d = demande('AUDIO');
      const issue = await avecIdRequete(['suivi-9'], () => service.traiter(d));
      expect(issue).toEqual({
        statut: 'termine',
        ...contenu.resultats.get(d.requeteId),
      });
      expect(issue).toHaveProperty(
        'mediaId',
        expect.stringMatching(/^\w{24}$/),
      );

      const [, envoi] = contenu.recus;
      expect(envoi.chemin).toBe('/internal/resultats/audio');
      expect(envoi.xRequestId).toBe('suivi-9');
      const formulaire = await new Response(new Uint8Array(envoi.corps), {
        headers: { 'content-type': envoi.type },
      }).formData();
      const fichier = formulaire.get('fichier') as File;
      formulaire.delete('fichier');
      expect(Object.fromEntries(formulaire)).toEqual({
        requeteId: d.requeteId,
        livreId: LIVRE,
        chapitre: '2',
        type: 'AUDIO',
      });
      expect(fichier.type).toBe('audio/wav');
      const recu = JSON.parse((await fichier.text()).slice(12)) as {
        args: string[];
        texte: string;
      };
      expect(recu.args).toEqual([
        '-v',
        'fr',
        '-s',
        '140',
        '-g',
        '3',
        '--stdin',
        '-w',
        expect.stringContaining('mozart-audio-'),
      ]);
      expect(recu.texte).toBe('Été  ; ls "$HOME" & œuvre.\nFin.');
    });

    it('donne à espeak-ng la dernière lettre d’un texte sans ponctuation', async () => {
      contenu.chapitres.set(LECTURE, 'Il revient cet été');
      await service.traiter(demande('AUDIO'));
      const corps = contenu.recus[1].corps.toString();
      expect(corps).toContain('"texte":"Il revient cet été"');
    });

    it('reprend la synthèse après une panne de la machine', async () => {
      const synthetiser = vi
        .spyOn(synthese, 'synthetiser')
        .mockRejectedValueOnce(new PannePassagere('spawn EAGAIN'));
      expect(await service.traiter(demande('AUDIO'))).toMatchObject({
        statut: 'termine',
      });
      expect(synthetiser).toHaveBeenCalledTimes(2);
      expect(attentes).toEqual([2000, 1000]);
    });

    it('abandonne la synthèse après un essai et trois reprises', async () => {
      const synthetiser = vi
        .spyOn(synthese, 'synthetiser')
        .mockRejectedValue(new PannePassagere('spawn EAGAIN'));
      expect(await service.traiter(demande('AUDIO'))).toEqual({
        statut: 'echec',
        erreur: MESSAGES.indisponible,
      });
      expect(synthetiser).toHaveBeenCalledTimes(4);
      expect(chemins()).toEqual([`GET ${LECTURE}`]);
    });

    it('ne lit que les AUDIO_MAX_CARACTERES premiers caractères', async () => {
      contenu.chapitres.set(LECTURE, 'mot '.repeat(1000));
      const synthetiser = vi.spyOn(synthese, 'synthetiser');
      await service.traiter(demande('AUDIO'));
      expect(synthetiser.mock.calls[0][0]).toHaveLength(1499);
    });

    it.each<[string, Partial<ReglagesSynthese>, string]>([
      [
        'espeak-ng absent',
        { commande: ['programme-absent-b6'] },
        MESSAGES.audioIndisponible,
      ],
      [
        'délai dépassé',
        { commande: faux('sans-fin'), delaiMs: 1500 },
        MESSAGES.audioTropLong,
      ],
      ['code 1', { commande: faux('code-1') }, MESSAGES.audioImpossible],
      [
        'aucun fichier',
        { commande: faux('aucun-fichier') },
        MESSAGES.audioImpossible,
      ],
      [
        'fichier qui n’est pas un WAV',
        { commande: faux('pas-un-wav') },
        MESSAGES.audioImpossible,
      ],
    ])('échoue sans rien envoyer : %s', async (_, regles, erreur) => {
      Object.assign(reglages, regles);
      expect(await service.traiter(demande('AUDIO'))).toEqual({
        statut: 'echec',
        erreur,
      });
      expect(chemins()).toEqual([`GET ${LECTURE}`]);
      expect(attentes).toEqual([2000]);
    });

    it('dit au démarrage si espeak-ng est là', async () => {
      await synthese.onApplicationBootstrap();
      expect(journal).toEqual([
        'log Synthèse vocale prête : eSpeak NG text-to-speech: 1.52 (faux)',
      ]);
      journal.length = 0;
      reglages.commande = ['programme-absent-b6'];
      await synthese.onApplicationBootstrap();
      expect(journal).toEqual([
        "warn Synthèse vocale indisponible (programme-absent-b6 introuvable) : les demandes d'audio finiront en échec, les résumés fonctionnent",
      ]);
    });
  });

  it('n’a aucun détail technique dans les messages à l’étudiant', () => {
    for (const message of Object.values(MESSAGES)) {
      expect(message).toMatch(/^[A-Z].*\.$/);
      expect(message).not.toMatch(/https?:|contenu:|espeak|Kafka|\d{3}/);
      // requetes coupe un message plus long.
      expect(message.length).toBeLessThanOrEqual(500);
    }
  });
});
