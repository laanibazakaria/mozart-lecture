---
name: kafka-evenements-mozart
description: Produire ou consommer un événement Kafka de MOZART - clés, groupes, offsets, outbox
---

# Événements Kafka de MOZART

## Contrat

Topics, clés, groupes, enveloppe et schémas : `docs/contrats/evenements.md`. N'inventez ni
topic ni champ ; les topics existent déjà (création automatique désactivée).

## Client

- Transport Kafka de `@nestjs/microservices`, qui s'appuie sur KafkaJS 2.2.4 :
  `npm i @nestjs/microservices kafkajs`. KafkaJS n'est plus maintenu : restez sur ses
  fonctions de base et ne changez pas de client sans accord.
- Brokers : variable `KAFKA_BROKERS`, `kafka:9092` dans Docker, `localhost:9094` en local.
- `clientId` : le nom du service. `postfixId: ''` pour que les groupes gardent exactement
  les noms du contrat (sinon Nest ajoute `-server` ou `-client`).
- Producteur : `allowAutoTopicCreation: false`, `idempotent: true`, et
  `createPartitioner: Partitioners.DefaultPartitioner` (évite l'avertissement de KafkaJS 2).

## Produire

- Toujours une clé, celle du contrat (`livreId` ou `requeteId`) : elle choisit la
  partition, donc l'ordre des messages d'une même entité.
- Valeur : l'enveloppe JSON du contrat ; en-tête Kafka `x-request-id`.
- Service requetes : ne publiez jamais juste après l'INSERT de la demande. Écrivez le
  message dans la table `outbox`, dans la même transaction que la demande. Un relais lit
  toutes les `OUTBOX_INTERVALLE_MS` les lignes non publiées, dans l'ordre de création, les
  publie, puis remplit `publie_le`. Une ligne publiée deux fois est acceptable.

## Consommer

- Application hybride : `app.connectMicroservice({ transport: Transport.KAFKA, options })`,
  puis `await app.startAllMicroservices()` avant `app.listen()`.
- `consumer: { groupId: '<groupe du contrat>' }`, `run: { autoCommit: false }`.
- Gestionnaire `@EventPattern('<topic>')` avec `@Payload()` et `@Ctx() ctx: KafkaContext`.
- Validez l'offset suivant (`offset + 1`) avec `ctx.getConsumer().commitOffsets(...)`
  seulement après un traitement réussi ou un échec définitif enregistré.
- Idempotence : un message déjà traité (même `id`, ou statut déjà atteint) est ignoré.
- Erreur passagère (réseau, 5xx) : jusqu'à `TENTATIVES_MAX` essais, attente de 1 s, 2 s,
  puis 4 s. Erreur définitive (404, données invalides) : statut `echec` tout de suite.
- Un gestionnaire ne bloque jamais une partition indéfiniment : chaque appel a un délai.

## Vérifier

```bash
docker compose exec kafka /opt/kafka/bin/kafka-topics.sh \
  --bootstrap-server kafka:9092 --describe --topic mozart.requetes.soumises
docker compose exec kafka /opt/kafka/bin/kafka-console-consumer.sh \
  --bootstrap-server kafka:9092 --topic mozart.requetes.statuts \
  --from-beginning --property print.key=true
docker compose exec kafka /opt/kafka/bin/kafka-consumer-groups.sh \
  --bootstrap-server kafka:9092 --describe --group traitement
```
