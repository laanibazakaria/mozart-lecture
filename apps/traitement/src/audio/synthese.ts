import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { messageDe } from '../commun/message-erreur.js';
import type { Configuration } from '../config.js';
import {
  ErreurDefinitive,
  MESSAGES,
  PannePassagere,
} from '../traitement/erreurs.js';
import { optionsPiper, PIPER } from './piper.js';

export interface ReglagesSynthese {
  /** Le programme, puis ses éventuels premiers arguments (tests). */
  commande: readonly [string, ...string[]];
  /** Au-delà, le programme est tué. */
  delaiMs: number;
}

export const REGLAGES_SYNTHESE = Symbol('REGLAGES_SYNTHESE');
export const REGLAGES_PAR_DEFAUT: ReglagesSynthese = {
  commande: ['espeak-ng'],
  delaiMs: 60_000,
};
/** Piper demande environ 1 s pour 100 caractères, et plus sur une machine chargée. */
const REGLAGES_PIPER: ReglagesSynthese = {
  commande: [PIPER],
  delaiMs: 180_000,
};

export const reglagesDe = (
  config: ConfigService<Configuration, true>,
): ReglagesSynthese =>
  config.get('MOTEUR_AUDIO', { infer: true }) === 'piper'
    ? REGLAGES_PIPER
    : REGLAGES_PAR_DEFAUT;

const DELAI_VERSION_MS = 5000;
const SORTIE_MAX = 500;
/**
 * Caractères de contrôle, sauf la tabulation et la fin de ligne : espeak-ng lit certains
 * d'entre eux comme des commandes.
 */
const CONTROLES = /[^\P{Cc}\t\n]/gu;
/** La machine manque de processus, de fichiers, de mémoire ou de disque, un instant. */
const PENURIES = new Set([
  'EAGAIN',
  'EBUSY',
  'EMFILE',
  'ENFILE',
  'ENOMEM',
  'ENOSPC',
]);

class ProgrammeAbsent extends Error {}
class DelaiDepasse extends Error {}
/** Arrêté de l'extérieur : mémoire épuisée (SIGKILL) ou arrêt demandé (SIGTERM). */
class ProgrammeInterrompu extends Error {}

/** Synthèse vocale par piper ou espeak-ng, un programme à part, lancé pour chaque demande. */
@Injectable()
export class Synthese implements OnApplicationBootstrap {
  private readonly journal = new Logger(Synthese.name);
  /** Options du programme choisi, pour écrire le WAV dans ce fichier. */
  private readonly options: (fichier: string) => string[];

  constructor(
    config: ConfigService<Configuration, true>,
    @Inject(REGLAGES_SYNTHESE) private readonly reglages: ReglagesSynthese,
  ) {
    if (config.get('MOTEUR_AUDIO', { infer: true }) === 'piper') {
      this.options = optionsPiper;
      return;
    }
    const diction = [
      '-v',
      config.get('VOIX_AUDIO', { infer: true }),
      '-s',
      String(config.get('VITESSE_AUDIO', { infer: true })),
      '-g',
      String(config.get('PAUSE_MOTS_AUDIO', { infer: true })),
    ];
    this.options = (fichier) => [...diction, '--stdin', '-w', fichier];
  }

  /** Dit au démarrage si le programme est là. Sans lui, le service marche pour les résumés. */
  async onApplicationBootstrap(): Promise<void> {
    try {
      const version = await this.lancer(['--version'], '', DELAI_VERSION_MS);
      this.journal.log(`Synthèse vocale prête : ${version.trim()}`);
    } catch (erreur) {
      this.journal.warn(
        `Synthèse vocale indisponible (${messageDe(erreur)}) : les demandes d'audio finiront en échec, les résumés fonctionnent`,
      );
    }
  }

  /**
   * Le texte lu à voix haute, au format WAV. PannePassagere si la machine manque de
   * ressources ou si le programme est interrompu. Toute autre erreur est définitive :
   * relancer le même programme sur le même texte donnerait le même résultat.
   */
  async synthetiser(texte: string): Promise<Uint8Array<ArrayBuffer>> {
    let dossier: string | undefined;
    try {
      dossier = await mkdtemp(join(tmpdir(), 'mozart-audio-'));
      const fichier = join(dossier, 'chapitre.wav');
      await this.lancer(
        this.options(fichier),
        // La fin de ligne protège la dernière lettre : avec --stdin, le code d'origine
        // d'espeak-ng 1.52 efface le dernier octet. Debian, donc notre image, le corrige.
        `${texte.replace(CONTROLES, ' ')}\n`,
        this.reglages.delaiMs,
      );
      const wav = new Uint8Array(await readFile(fichier));
      if (!estWav(wav)) throw new Error("le fichier produit n'est pas un WAV");
      return wav;
    } catch (erreur) {
      const detail = `synthèse vocale : ${messageDe(erreur)}`;
      if (estPassagere(erreur)) {
        throw new PannePassagere(detail, { cause: erreur });
      }
      throw new ErreurDefinitive(messageEtudiant(erreur), detail, {
        cause: erreur,
      });
    } finally {
      if (dossier !== undefined) await this.supprimer(dossier);
    }
  }

  /**
   * Lance le programme sans passer par un shell : le texte du livre n'arrive que par son
   * entrée standard, jamais dans une ligne de commande. Renvoie sa sortie, une fois le
   * programme terminé, même s'il a fallu le tuer.
   */
  private lancer(
    args: string[],
    entree: string,
    delaiMs: number,
  ): Promise<string> {
    const [programme, ...debut] = this.reglages.commande;
    return new Promise((reussir, echouer) => {
      const enfant = spawn(programme, [...debut, ...args], {
        shell: false,
        // Piper s'appuie sur ONNX Runtime, qui sinon envoie des mesures d'usage à Microsoft.
        env: { ...process.env, ORT_DISABLE_TELEMETRY: '1' },
        windowsHide: true,
      });
      let sortie = '';
      let erreurs = '';
      let tropLong = false;
      const minuteur = setTimeout(() => {
        tropLong = true;
        enfant.kill('SIGKILL');
      }, delaiMs);

      enfant.once('error', (erreur: NodeJS.ErrnoException) => {
        clearTimeout(minuteur);
        echouer(
          erreur.code === 'ENOENT'
            ? new ProgrammeAbsent(`${programme} introuvable`)
            : erreur,
        );
      });
      // Lancement raté : « error » va suivre. Sans fichier disponible (EMFILE), Node.js ne
      // crée même pas les flux : y toucher arrêterait tout le service.
      if (enfant.pid === undefined) return;

      enfant.stdout.setEncoding('utf8').on('data', (morceau: string) => {
        sortie = (sortie + morceau).slice(0, SORTIE_MAX);
      });
      enfant.stderr.setEncoding('utf8').on('data', (morceau: string) => {
        erreurs = (erreurs + morceau).slice(0, SORTIE_MAX);
      });
      enfant.once('close', (code, signal) => {
        clearTimeout(minuteur);
        if (tropLong) {
          echouer(new DelaiDepasse(`${programme} tué après ${delaiMs} ms`));
        } else if (code === 0) {
          reussir(sortie);
        } else {
          const message =
            `${programme} a échoué (${signal ?? `code ${code}`}) ${erreurs.trim()}`.trimEnd();
          const interrompu = signal === 'SIGKILL' || signal === 'SIGTERM';
          echouer(
            interrompu ? new ProgrammeInterrompu(message) : new Error(message),
          );
        }
      });
      // Un programme arrêté avant d'avoir tout lu : son code de sortie dit déjà l'échec.
      enfant.stdin.on('error', () => undefined);
      enfant.stdin.end(entree);
    });
  }

  private async supprimer(dossier: string): Promise<void> {
    try {
      // Sous Windows, un fichier peut rester occupé un instant après la fin du programme.
      await rm(dossier, { recursive: true, force: true, maxRetries: 5 });
    } catch (erreur) {
      this.journal.warn(
        `Dossier temporaire non supprimé : ${messageDe(erreur)}`,
      );
    }
  }
}

function estPassagere(erreur: unknown): boolean {
  if (erreur instanceof ProgrammeInterrompu) return true;
  const { code } = erreur as { code?: unknown };
  return typeof code === 'string' && PENURIES.has(code);
}

function messageEtudiant(erreur: unknown): string {
  if (erreur instanceof ProgrammeAbsent) return MESSAGES.audioIndisponible;
  if (erreur instanceof DelaiDepasse) return MESSAGES.audioTropLong;
  return MESSAGES.audioImpossible;
}

/** En-tête d'un fichier WAV : « RIFF », quatre octets de taille, puis « WAVE ». */
function estWav(octets: Uint8Array): boolean {
  const ascii = (debut: number) =>
    String.fromCharCode(...octets.subarray(debut, debut + 4));
  return ascii(0) === 'RIFF' && ascii(8) === 'WAVE';
}
