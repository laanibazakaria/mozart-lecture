import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import { optionsBase } from '../src/base-de-donnees.js';
import { lireConfiguration } from '../src/config.js';
import {
  lireRequeteStatut,
  type StatutRecu,
} from '../src/contrats/requete-statut.js';
import {
  CleDejaEmployee,
  DepotRequetes,
  LIMITE_LISTE,
  type NouvelleRequete,
} from '../src/requetes/depot-requetes.js';

// Le vrai SQL de DepotRequetes, contre PostgreSQL : migrations, index unique, transaction,
// UPDATE conditionnel, outbox. PGPASSWORD vient de l'environnement (variable obligatoire).
const SCHEMA = `essai_${randomUUID().replaceAll('-', '').slice(0, 12)}`;
const config = lireConfiguration(process.env);

const lina = randomUUID();
const autre = randomUUID();
const nouvelle = (champs: Partial<NouvelleRequete> = {}): NouvelleRequete => ({
  utilisateurId: lina,
  livreId: randomUUID(),
  chapitre: 2,
  type: 'RESUME',
  cleIdempotence: null,
  xRequestId: 'integration',
  ...champs,
});
const statut = (
  requeteId: string,
  champs: Partial<StatutRecu>,
): StatutRecu => ({
  id: randomUUID(),
  requeteId,
  statut: 'en_cours',
  resultatId: null,
  erreur: null,
  ...champs,
});

describe('DepotRequetes contre PostgreSQL', () => {
  let administration: DataSource;
  let base: DataSource;
  let depot: DepotRequetes;

  beforeAll(async () => {
    const connexion = optionsBase(config);
    administration = await new DataSource({
      ...connexion,
      migrationsRun: false,
    }).initialize();
    await administration.query(`CREATE SCHEMA ${SCHEMA}`);
    // Les migrations n'écrivent pas de schéma : tout se crée dans le schéma d'essai.
    base = await new DataSource({
      ...connexion,
      schema: SCHEMA,
      // Lecture séquentielle forcée : l'ordre de l'outbox ne doit pas dépendre de l'index
      // que PostgreSQL choisit, seulement de l'ORDER BY.
      extra: {
        ...connexion.extra,
        options: `-c search_path=${SCHEMA} -c enable_indexscan=off -c enable_bitmapscan=off -c enable_indexonlyscan=off`,
      },
    }).initialize();
    // Garde-fou : jamais de TRUNCATE hors du schéma d'essai.
    const [{ schema }] = (await base.query(
      'SELECT current_schema() AS schema',
    )) as { schema: string }[];
    if (schema !== SCHEMA) {
      throw new Error(
        `schéma courant ${schema}, ${SCHEMA} attendu : test arrêté`,
      );
    }
    depot = new DepotRequetes(base);
  });

  afterAll(async () => {
    await base?.destroy();
    await administration?.query(`DROP SCHEMA IF EXISTS ${SCHEMA} CASCADE`);
    await administration?.destroy();
  });

  beforeEach(async () => {
    await base.query(`TRUNCATE ${SCHEMA}.requetes, ${SCHEMA}.outbox`);
  });

  const outbox = () =>
    base.query(
      'SELECT id, topic, cle, valeur, x_request_id, publie_le FROM outbox ORDER BY position',
    ) as Promise<
      {
        id: string;
        topic: string;
        cle: string;
        valeur: { id: string; data: Record<string, unknown> };
        x_request_id: string;
        publie_le: Date | null;
      }[]
    >;
  const nombreRequetes = async () =>
    Number(
      (
        (await base.query('SELECT count(*) AS n FROM requetes')) as {
          n: string;
        }[]
      )[0].n,
    );

  describe('création', () => {
    it('écrit la demande et son message requete.soumise dans l’outbox', async () => {
      const requete = await depot.creer(nouvelle({ xRequestId: 'creation-1' }));
      expect(requete).toMatchObject({
        utilisateurId: lina,
        statut: 'en_attente',
        resultatId: null,
        erreur: null,
      });
      expect(requete.creeLe).toBeInstanceOf(Date);
      const [message, ...reste] = await outbox();
      expect(reste).toEqual([]);
      expect(message).toMatchObject({
        topic: 'mozart.requetes.soumises',
        cle: requete.id,
        x_request_id: 'creation-1',
        publie_le: null,
      });
      expect(message.valeur).toMatchObject({
        id: message.id,
        type: 'requete.soumise',
        correlationId: 'creation-1',
        data: { requeteId: requete.id, utilisateurId: lina },
      });
    });

    it('n’écrit rien si le message ne peut pas être écrit : une seule transaction', async () => {
      // x_request_id est NOT NULL : l'INSERT dans l'outbox échoue après celui de la demande.
      await expect(
        depot.creer(nouvelle({ xRequestId: null as unknown as string })),
      ).rejects.toThrow();
      expect(await nombreRequetes()).toBe(0);
      expect(await outbox()).toEqual([]);
    });

    it('refuse la même clé pour le même utilisateur, sans rien écrire', async () => {
      await depot.creer(nouvelle({ cleIdempotence: 'cle-1' }));
      await expect(
        depot.creer(nouvelle({ cleIdempotence: 'cle-1' })),
      ).rejects.toBeInstanceOf(CleDejaEmployee);
      expect(await nombreRequetes()).toBe(1);
      expect(await outbox()).toHaveLength(1);
    });

    it('accepte la même clé pour un autre utilisateur, et plusieurs demandes sans clé', async () => {
      await depot.creer(nouvelle({ cleIdempotence: 'cle-1' }));
      await depot.creer(
        nouvelle({ cleIdempotence: 'cle-1', utilisateurId: autre }),
      );
      await depot.creer(nouvelle());
      await depot.creer(nouvelle());
      expect(await nombreRequetes()).toBe(4);
    });

    it('départage dix envois simultanés de la même clé : un seul gagne', async () => {
      const issues = await Promise.allSettled(
        Array.from({ length: 10 }, () =>
          depot.creer(nouvelle({ cleIdempotence: 'cle-course' })),
        ),
      );
      expect(issues.filter((i) => i.status === 'fulfilled')).toHaveLength(1);
      for (const issue of issues.filter((i) => i.status === 'rejected')) {
        expect(issue.reason).toBeInstanceOf(CleDejaEmployee);
      }
      expect(await outbox()).toHaveLength(1);
    });
  });

  describe('lecture', () => {
    it('trouve par clé et par identifiant, pour son propriétaire seulement', async () => {
      const requete = await depot.creer(nouvelle({ cleIdempotence: 'cle-1' }));
      expect((await depot.trouverParCle(lina, 'cle-1'))?.id).toBe(requete.id);
      expect(await depot.trouverParCle(autre, 'cle-1')).toBeNull();
      expect((await depot.trouver(requete.id, lina))?.id).toBe(requete.id);
      expect(await depot.trouver(requete.id, autre)).toBeNull();
    });

    it(`liste les ${LIMITE_LISTE} plus récentes de l’utilisateur, la plus récente d’abord`, async () => {
      const ids: string[] = [];
      for (let i = 0; i < LIMITE_LISTE + 2; i += 1) {
        ids.push((await depot.creer(nouvelle())).id);
      }
      await depot.creer(nouvelle({ utilisateurId: autre }));
      const liste = await depot.lister(lina);
      expect(liste.map((r) => r.id)).toEqual(
        ids.toReversed().slice(0, LIMITE_LISTE),
      );
    });
  });

  describe('statuts', () => {
    it('avance sans jamais reculer, et ignore un statut final suivant', async () => {
      const { id } = await depot.creer(nouvelle());
      const lire = async () => (await depot.trouver(id, lina))!;

      expect(
        await depot.appliquerStatut(statut(id, { statut: 'en_cours' })),
      ).toBe('applique');
      expect(
        await depot.appliquerStatut(statut(id, { statut: 'en_cours' })),
      ).toBe('ignore');
      expect(
        await depot.appliquerStatut(
          statut(id, {
            statut: 'termine',
            resultatId: '675a1f0c9b3e4a2d1c0b9a87',
          }),
        ),
      ).toBe('applique');
      expect(
        await depot.appliquerStatut(statut(id, { statut: 'en_cours' })),
      ).toBe('ignore');
      expect(
        await depot.appliquerStatut(
          statut(id, { statut: 'echec', erreur: 'tard' }),
        ),
      ).toBe('ignore');

      const finale = await lire();
      expect(finale).toMatchObject({
        statut: 'termine',
        resultatId: '675a1f0c9b3e4a2d1c0b9a87',
        erreur: null,
      });
      expect(finale.majLe.getTime()).toBeGreaterThan(finale.creeLe.getTime());
    });

    it('passe directement de en_attente à echec, avec son erreur', async () => {
      const { id } = await depot.creer(nouvelle());
      await depot.appliquerStatut(
        statut(id, { statut: 'echec', erreur: 'Chapitre introuvable.' }),
      );
      expect(await depot.trouver(id, lina)).toMatchObject({
        statut: 'echec',
        erreur: 'Chapitre introuvable.',
      });
    });

    it('enregistre un echec dont l’erreur contenait le caractère nul', async () => {
      // Le message « poison » de la relecture : sans nettoyage, PostgreSQL répond 22021.
      const { id } = await depot.creer(nouvelle());
      const lu = lireRequeteStatut({
        id: randomUUID(),
        type: 'requete.statut',
        version: 1,
        data: {
          requeteId: id,
          statut: 'echec',
          erreur: 'stderr\u0000 : panne',
        },
      });
      if (typeof lu === 'string') throw new Error(lu);
      expect(await depot.appliquerStatut(lu)).toBe('applique');
      expect(await depot.trouver(id, lina)).toMatchObject({
        statut: 'echec',
        erreur: 'stderr : panne',
      });
    });

    it('dit qu’une demande est inconnue', async () => {
      expect(await depot.appliquerStatut(statut(randomUUID(), {}))).toBe(
        'inconnu',
      );
    });
  });

  describe('outbox', () => {
    it('donne les messages dans l’ordre d’écriture et ne marque que ceux qui sont partis', async () => {
      const ids = [];
      for (let i = 0; i < 3; i += 1)
        ids.push((await depot.creer(nouvelle())).id);

      let recus: string[] = [];
      const publies = await depot.publierEnAttente(10, async (messages) => {
        recus = messages.map((m) => m.cle);
        expect(messages[0]).toMatchObject({
          topic: 'mozart.requetes.soumises',
          xRequestId: 'integration',
        });
        expect(JSON.parse(messages[0].valeur)).toMatchObject({
          data: { requeteId: ids[0] },
        });
        return [messages[0].id];
      });
      expect(publies).toBe(1);
      expect(recus).toEqual(ids);

      const lignes = await outbox();
      expect(lignes.map((l) => l.publie_le !== null)).toEqual([
        true,
        false,
        false,
      ]);

      // Le passage suivant reprend au premier message resté en attente.
      let suivants: string[] = [];
      await depot.publierEnAttente(10, async (messages) => {
        suivants = messages.map((m) => m.cle);
        return messages.map((m) => m.id);
      });
      expect(suivants).toEqual(ids.slice(1));
      expect(await depot.enAttente()).toBe(0);
    });

    it('trie par position, pas par l’ordre où PostgreSQL range les lignes', async () => {
      const ids = [];
      for (let i = 0; i < 3; i += 1)
        ids.push((await depot.creer(nouvelle())).id);
      // Une mise à jour écrit une nouvelle version de la ligne, après les autres : sans
      // ORDER BY, la lecture rendrait le premier message en dernier.
      await base.query(
        `UPDATE ${SCHEMA}.outbox SET x_request_id = 'deplace' WHERE cle = $1`,
        [ids[0]],
      );
      let recus: string[] = [];
      await depot.publierEnAttente(10, async (messages) => {
        recus = messages.map((m) => m.cle);
        return [];
      });
      expect(recus).toEqual(ids);
    });

    it('respecte la limite du lot', async () => {
      for (let i = 0; i < 3; i += 1) await depot.creer(nouvelle());
      let taille = 0;
      await depot.publierEnAttente(2, async (messages) => {
        taille = messages.length;
        return [];
      });
      expect(taille).toBe(2);
    });

    it('ne donne jamais à un second relais les messages déjà pris (SKIP LOCKED)', async () => {
      await depot.creer(nouvelle());
      await depot.creer(nouvelle());
      let second: number | undefined;
      await depot.publierEnAttente(10, async (messages) => {
        // Pendant que le premier relais tient ses lignes, le second ne doit ni les prendre
        // ni attendre leur libération.
        const issue = await Promise.race([
          depot.publierEnAttente(10, async (m) => {
            second = m.length;
            return m.map((x) => x.id);
          }),
          new Promise<'bloque'>((suite) =>
            setTimeout(() => suite('bloque'), 2000),
          ),
        ]);
        expect(issue).toBe(0);
        return messages.map((m) => m.id);
      });
      expect(second).toBeUndefined();
      expect(await depot.enAttente()).toBe(0);
    });
  });
});
