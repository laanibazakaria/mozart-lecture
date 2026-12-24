import { Injectable, Logger } from '@nestjs/common';
import { Probleme } from '../commun/probleme.js';
import type { Chapitre, ChapitreTexte, Import } from '../contrats/contenu.js';
import { PublicationService } from '../evenements/publication.service.js';
import { decouper } from './decoupage.js';
import { DepotChapitres } from './depot-chapitres.js';

const UTF8 = new TextDecoder('utf-8', { fatal: true });

@Injectable()
export class ChapitresService {
  private readonly journal = new Logger(ChapitresService.name);

  constructor(
    private readonly depot: DepotChapitres,
    private readonly publication: PublicationService,
  ) {}

  /**
   * Enregistre le texte d'un livre, puis l'annonce au catalogue par contenu.importe.
   * contenu ne connaît pas le catalogue : il ne vérifie pas que le livre existe, et le
   * catalogue ignore un livreId inconnu.
   */
  async importer(livreId: string, octets: Buffer | undefined): Promise<Import> {
    if (octets === undefined) {
      throw new Probleme(
        400,
        'Formulaire multipart/form-data attendu, avec le texte dans le champ « fichier ».',
      );
    }
    let texte: string;
    try {
      texte = UTF8.decode(octets);
    } catch {
      throw new Probleme(400, 'Le fichier doit être du texte en UTF-8.');
    }

    const chapitres = decouper(texte);
    const nbMots = chapitres.reduce((total, c) => total + c.nbMots, 0);
    if (nbMots === 0) {
      throw new Probleme(400, 'Le fichier ne contient aucun texte.');
    }

    await this.depot.remplacer(livreId, chapitres);
    const resultat: Import = { livreId, nbChapitres: chapitres.length, nbMots };
    try {
      await this.publication.publierContenuImporte(resultat);
    } catch (erreur) {
      // Le texte est enregistré, mais le livre resterait en brouillon : on le dit, et
      // l'enseignant réimporte le même fichier, ce qui ne change rien d'autre.
      this.journal.error(
        `contenu.importe non publié pour le livre ${livreId}`,
        erreur instanceof Error ? erreur.stack : undefined,
      );
      throw new Probleme(
        503,
        "Le texte est enregistré, mais le catalogue n'a pas pu être prévenu. Réessayez l'import dans un instant.",
      );
    }
    this.journal.log(
      `livre ${livreId} importé : ${resultat.nbChapitres} chapitres, ${nbMots} mots`,
    );
    return resultat;
  }

  lister(livreId: string): Promise<Chapitre[]> {
    return this.depot.lister(livreId);
  }

  /** Chapitre d'un livre ; 404 s'il n'existe pas, ou si le numéro est mal formé. */
  async lire(livreId: string, numero: string): Promise<ChapitreTexte> {
    const n = /^\d{1,6}$/.test(numero) ? Number(numero) : 0;
    const chapitre = n >= 1 ? await this.depot.trouver(livreId, n) : null;
    if (!chapitre) {
      throw new Probleme(
        404,
        `Aucun chapitre ${numero} pour le livre ${livreId}.`,
      );
    }
    return chapitre;
  }
}
