# Contrat des événements de MOZART Lecture (version 1)

Kafka 4.4 en mode KRaft. La création automatique des topics est désactivée : le service
`kafka-init` du fichier Compose crée les topics ci-dessous au démarrage.

## Topics

| Topic | Partitions | Clé | Producteur | Consommateur (groupe) |
|---|---|---|---|---|
| mozart.contenu.importe | 3 | livreId | contenu | catalogue (catalogue) |
| mozart.requetes.soumises | 6 | requeteId | requetes, par sa boîte d'envoi | traitement (traitement) |
| mozart.requetes.statuts | 3 | requeteId | traitement | requetes (requetes) |

Adresse du broker : `kafka:9092` dans Docker, `localhost:9094` depuis votre machine.
Facteur de réplication 1 (un seul broker en développement).

## Enveloppe commune

Chaque message est un objet JSON en UTF-8 :

```json
{
  "id": "6f1c2b9e-4a8d-4f61-9a55-2f4f1d3c8e10",
  "type": "requete.soumise",
  "version": 1,
  "source": "requetes",
  "time": "2026-12-08T10:15:30.000Z",
  "correlationId": "c1d6a6e2-0b0e-4c4b-8a3e-7d8f0f5a2b11",
  "data": { }
}
```

- `id` identifie le message : un consommateur qui l'a déjà traité l'ignore.
- `correlationId` reprend le `x-request-id` de la requête HTTP d'origine ; il est aussi
  copié dans l'en-tête Kafka `x-request-id`.
- Évolution : on ajoute des champs facultatifs sans changer `version` ; un changement
  incompatible crée `version: 2`, et les consommateurs acceptent les deux pendant la
  transition.

## Événements

`contenu.importe` sur `mozart.contenu.importe` : le texte d'un livre est enregistré.

```json
{ "livreId": "uuid", "nbChapitres": 3, "nbMots": 5210 }
```

Le catalogue met à jour `nbChapitres` et `nbMots`, et passe le livre à `disponible`.
Un `livreId` inconnu est journalisé puis ignoré.

`requete.soumise` sur `mozart.requetes.soumises` : un utilisateur demande un traitement.

```json
{ "requeteId": "uuid", "utilisateurId": "uuid", "livreId": "uuid",
  "chapitre": 2, "type": "RESUME" }
```

`requete.statut` sur `mozart.requetes.statuts` : le traitement avance.

```json
{ "requeteId": "uuid", "statut": "termine",
  "resultatId": "675a1f0c9b3e4a2d1c0b9a87", "mediaId": null, "erreur": null }
```

`statut` vaut `en_cours`, `termine` ou `echec` ; `resultatId` est présent pour `termine`,
`mediaId` pour un audio, `erreur` pour `echec`.

## Règles de traitement

- Garantie « au moins une fois » : le consommateur valide l'offset après avoir traité le
  message, jamais avant. Un message peut donc arriver deux fois : chaque traitement est
  idempotent.
- Les statuts d'une demande avancent sans jamais reculer :
  `en_attente` → `en_cours` → `termine` ou `echec` ; un statut plus ancien que le statut
  enregistré est ignoré.
- Une erreur passagère (réseau, réponse 5xx) est réessayée jusqu'à 3 fois, avec une attente
  croissante ; une erreur définitive (chapitre introuvable) donne tout de suite `echec`.
- La demande est publiée par une boîte d'envoi transactionnelle (outbox) : la ligne de la
  demande et le message à publier sont écrits dans la même transaction PostgreSQL ; un
  relais publie les messages en attente, puis les marque publiés.
