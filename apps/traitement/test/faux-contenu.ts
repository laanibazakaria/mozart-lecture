import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

export interface AppelRecu {
  methode: string;
  chemin: string;
  xRequestId: unknown;
  type: string;
  corps: Buffer;
}

/** « muet » ne répond jamais ; « coupe » ferme la connexion ; un nombre est un statut. */
export type Panne = 'muet' | 'coupe' | 'corps-muet' | number;

/**
 * Faux service contenu : les trois routes internes, avec la même idempotence que le vrai.
 * « pannes » donne le comportement des prochains appels, dans l'ordre ; « apres » le répète
 * une fois la liste vide.
 */
export class FauxContenu {
  private readonly serveur: Server;
  readonly chapitres = new Map<string, string>();
  readonly resultats = new Map<
    string,
    { resultatId: string; mediaId?: string }
  >();
  recus: AppelRecu[] = [];
  statuts: number[] = [];
  pannes: Panne[] = [];
  apres: Panne | undefined;
  /** Enregistre le résultat, puis se tait : la réponse est perdue. */
  perdreReponse = false;
  /** Remplace le corps de toute réponse réussie. */
  corpsImpose: string | undefined;

  constructor() {
    this.serveur = createServer((requete, reponse) => {
      const morceaux: Buffer[] = [];
      requete.on('data', (m: Buffer) => morceaux.push(m));
      requete.on('end', () => {
        const methode = requete.method ?? '';
        const chemin = requete.url ?? '';
        const corps = Buffer.concat(morceaux);
        this.recus.push({
          methode,
          chemin,
          xRequestId: requete.headers['x-request-id'],
          type: requete.headers['content-type'] ?? '',
          corps,
        });
        const panne = this.pannes.shift() ?? this.apres;
        if (panne === 'muet') return;
        if (panne === 'coupe') {
          requete.socket.destroy();
          return;
        }
        if (panne === 'corps-muet') {
          reponse.writeHead(200).write('{');
          return;
        }
        const [statut, objet] =
          panne === undefined
            ? this.repondre(methode, chemin, corps)
            : [panne, {}];
        if (this.perdreReponse) {
          this.perdreReponse = false;
          requete.socket.destroy();
          return;
        }
        this.statuts.push(statut);
        reponse
          .writeHead(statut, { 'content-type': 'application/json' })
          .end(
            statut < 300 && this.corpsImpose !== undefined
              ? this.corpsImpose
              : JSON.stringify(objet),
          );
      });
    });
  }

  private repondre(
    methode: string,
    chemin: string,
    corps: Buffer,
  ): [number, unknown] {
    if (methode === 'GET') {
      const texte = this.chapitres.get(chemin);
      return texte === undefined ? [404, {}] : [200, { numero: 1, texte }];
    }
    const audio = chemin === '/internal/resultats/audio';
    if (!audio && chemin !== '/internal/resultats') return [404, {}];
    const requeteId = audio
      ? (/name="requeteId"\r\n\r\n([^\r]+)/.exec(
          corps.toString('latin1'),
        )?.[1] ?? '')
      : (JSON.parse(corps.toString()) as { requeteId: string }).requeteId;
    const existant = this.resultats.get(requeteId);
    if (existant) return [200, existant];
    const id = (n: number) => n.toString(16).padStart(24, '0');
    const resultat = {
      resultatId: id(this.resultats.size + 1),
      ...(audio ? { mediaId: id(this.resultats.size + 1001) } : {}),
    };
    this.resultats.set(requeteId, resultat);
    return [201, resultat];
  }

  async demarrer(): Promise<string> {
    await new Promise<void>((suite) => {
      this.serveur.listen(0, '127.0.0.1', suite);
    });
    return `http://127.0.0.1:${(this.serveur.address() as AddressInfo).port}`;
  }

  arreter(): void {
    this.serveur.closeAllConnections();
    this.serveur.close();
  }
}
