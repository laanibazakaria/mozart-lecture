// Utilisateur du service contenu, limité à sa propre base.
// MongoDB n'exécute ce script qu'au premier démarrage, quand le volume est vide.
db.getSiblingDB('contenu').createUser({
  user: 'contenu',
  pwd: process.env.CONTENU_DB_PASSWORD,
  roles: [{ role: 'readWrite', db: 'contenu' }],
});
