import { EventEmitter } from 'node:events';
import { HealthIndicatorService } from '@nestjs/terminus';
import { Kafka, type Consumer } from 'kafkajs';
import { EtatKafka } from './etat-kafka.js';

describe('EtatKafka', () => {
  const { events } = new Kafka({ brokers: ['localhost:1'] }).consumer({
    groupId: 'essai',
  });
  let emetteur: EventEmitter;
  let etat: EtatKafka;
  const arretDefinitif = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['performance'] });
    arretDefinitif.mockReset();
    emetteur = new EventEmitter();
    etat = new EtatKafka(new HealthIndicatorService());
    etat.suivre(
      Object.assign(emetteur, { events }) as unknown as Consumer,
      arretDefinitif,
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const statut = () => etat.verifier().kafka.status;

  it('n’est pas prêt avant le premier signe du consommateur', () => {
    expect(statut()).toBe('down');
  });

  it.each(['GROUP_JOIN', 'FETCH', 'HEARTBEAT'] as const)(
    'est prêt après %s, puis plus après 15 s de silence',
    (nom) => {
      emetteur.emit(events[nom], {});
      expect(statut()).toBe('up');
      vi.advanceTimersByTime(14_000);
      expect(statut()).toBe('up');
      vi.advanceTimersByTime(1_000);
      expect(statut()).toBe('down');
    },
  );

  it.each(['DISCONNECT', 'STOP'] as const)(
    'n’est plus prêt après %s',
    (nom) => {
      emetteur.emit(events.FETCH, {});
      emetteur.emit(events[nom], {});
      expect(statut()).toBe('down');
    },
  );

  it('attend la relance après une panne passagère', () => {
    emetteur.emit(events.FETCH, {});
    emetteur.emit(events.CRASH, { payload: { restart: true } });
    expect(statut()).toBe('down');
    expect(arretDefinitif).not.toHaveBeenCalled();
    emetteur.emit(events.GROUP_JOIN, {});
    expect(statut()).toBe('up');
  });

  it('signale un arrêt définitif', () => {
    emetteur.emit(events.CRASH, { payload: { restart: false } });
    expect(statut()).toBe('down');
    expect(arretDefinitif).toHaveBeenCalledOnce();
  });
});
