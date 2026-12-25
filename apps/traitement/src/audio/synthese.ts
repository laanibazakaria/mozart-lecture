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
import { ErreurDefinitive, MESSAGES } from '../traitement/erreurs.js';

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

const DELAI_VERSION_MS = 5000;
const SORTIE_MAX = 500;
/**
 * Caractères de contrôle, sauf la tabulation et la fin de ligne : espeak-ng lit certains
 * d'entre eux comme des commandes.
 */
const CONTROLES = /[^\P{Cc}\t\n]/gu;

class ProgrammeAbsent extends Error {}
class DelaiDepasse extends Error {}

/** Synthèse vocale par espeak-ng, un programme à part, lancé pour chaque demande. */
@Injectable()
export class Synthese implements OnApplicationBootstrap {
  private readonly journal = new Logger(Synthese.name);
  private readonly voix: string;

  constructor(
    config: ConfigService<Configuration, true>,
    @Inject(REGLAGES_SYNTHESE) private readonly reglages: ReglagesSynthese,
  ) {
    this.voix = config.get('VOIX_AUDIO', { infer: true });
  }

  /** Dit au démarrage si espeak-ng est là. Sans lui, le service marche pour les résumés. */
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
   * Le texte lu à voix haute, au format WAV. Toute erreur est définitive : relancer le même
   * programme sur le même texte donnerait le même résultat.
   */
  async synthetiser(texte: string): Promise<Uint8Array<ArrayBuffer>> {
    let dossier: string | undefined;
    try {
      dossier = await mkdtemp(join(tmpdir(), 'mozart-audio-'));
      const fichier = join(dossier, 'chapitre.wav');
      await this.lancer(
        ['-v', this.voix, '--stdin', '-w', fichier],
        texte.replace(CONTROLES, ' '),
        this.reglages.delaiMs,
      );
      const wav = new Uint8Array(await readFile(fichier));
      if (!estWav(wav)) throw new Error("le fichier produit n'est pas un WAV");
      return wav;
    } catch (erreur) {
      throw new ErreurDefinitive(
        messageEtudiant(erreur),
        `synthèse vocale : ${messageDe(erreur)}`,
        { cause: erreur },
      );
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
        windowsHide: true,
      });
      let sortie = '';
      let erreurs = '';
      let tropLong = false;
      const minuteur = setTimeout(() => {
        tropLong = true;
        enfant.kill('SIGKILL');
      }, delaiMs);

      enfant.stdout.setEncoding('utf8').on('data', (morceau: string) => {
        sortie = (sortie + morceau).slice(0, SORTIE_MAX);
      });
      enfant.stderr.setEncoding('utf8').on('data', (morceau: string) => {
        erreurs = (erreurs + morceau).slice(0, SORTIE_MAX);
      });
      enfant.once('error', (erreur: NodeJS.ErrnoException) => {
        clearTimeout(minuteur);
        echouer(
          erreur.code === 'ENOENT'
            ? new ProgrammeAbsent(`${programme} introuvable`)
            : erreur,
        );
      });
      enfant.once('close', (code, signal) => {
        clearTimeout(minuteur);
        if (tropLong) {
          echouer(new DelaiDepasse(`${programme} tué après ${delaiMs} ms`));
        } else if (code === 0) {
          reussir(sortie);
        } else {
          echouer(
            new Error(
              `${programme} a échoué (${signal ?? `code ${code}`}) ${erreurs.trim()}`.trimEnd(),
            ),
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
