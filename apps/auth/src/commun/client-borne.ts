import { Client, type ClientConfig } from 'pg';

/** pg déclare « query » avec dix signatures ; ici, seul son résultat compte. */
const ClientPg = Client as unknown as new (
  options?: ClientConfig,
) => Omit<Client, 'query'> & { query(...parametres: unknown[]): unknown };

/**
 * Connexion à PostgreSQL fermée dès qu'une requête dépasse query_timeout. Le pilote, lui, la
 * rendrait à la réserve avec sa transaction encore ouverte : les requêtes suivantes y seraient
 * exécutées, ou toutes refusées (500). Fermée, PostgreSQL annule sa transaction.
 */
export class ClientBorne extends ClientPg {
  override query(...parametres: unknown[]): unknown {
    const resultat = super.query(...parametres);
    if (resultat instanceof Promise) {
      // Inscrit avant l'appelant : la connexion est condamnée quand il apprend l'erreur.
      resultat.catch((erreur: unknown) => {
        if (erreur instanceof Error && erreur.message === 'Query read timeout')
          void this.end();
      });
    }
    return resultat;
  }
}
