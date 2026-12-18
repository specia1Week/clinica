import { env } from '../config/env.js';
import { logger } from '../shared/logging/logger.js';
import { cicloNotificaciones, EnviadorWhatsAppNoConfigurado } from '../modules/notificaciones/application/worker.js';

// Worker de notificaciones (WhatsApp). Idempotente por eventoId y protegido con FOR UPDATE SKIP LOCKED.
// La integración real de envío se inyecta por ENVIADOR; por defecto queda no-configurada (falla permanente, sin reintentos).
const enviador = new EnviadorWhatsAppNoConfigurado();
const INTERVALO_MS = 15_000;

async function tick() {
  try {
    const resultado = await cicloNotificaciones(enviador, 20);
    if (resultado.ejecutado && resultado.resultado.procesadas > 0) {
      logger.info({ ...resultado.resultado }, 'Lote de notificaciones procesado');
    }
  } catch (err) {
    logger.error({ err }, 'Error en worker de notificaciones');
  }
}

logger.info({ nodeEnv: env.NODE_ENV }, 'Worker de notificaciones iniciado');
void tick();
setInterval(() => { void tick(); }, INTERVALO_MS);
