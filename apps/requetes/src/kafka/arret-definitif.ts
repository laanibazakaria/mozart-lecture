import { Logger, type INestApplication } from '@nestjs/common';

const DELAI_ARRET_MS = 5000;

/**
 * Ce que fait le service quand KafkaJS ne relancera plus le consommateur : il s'arrête, et
 * Docker le relance. Au-delà du délai, une connexion encore ouverte ne le retient plus.
 */
export const arretDefinitif =
  (
    app: Pick<INestApplication, 'close'>,
    quitter: (code: number) => void = (code) => process.exit(code),
  ) =>
  (): void => {
    new Logger('Demarrage').fatal(
      'Consommateur Kafka arrêté définitivement : arrêt du service',
    );
    setTimeout(() => quitter(1), DELAI_ARRET_MS).unref();
    void app.close().finally(() => quitter(1));
  };
