import { logger } from '../../../shared/logging/logger.js';
import { db, conBloqueoAsesor } from '../../../shared/db/transaction.js';
import { limpiarErrorNotificacion, esErrorPermanente, proximoIntentoTrasFallo } from '../domain/tipos.js';
import { marcarNotificacionEnviada, marcarNotificacionFallida, reclamarNotificacionesPendientes } from '../infra/notificaciones-repo.js';

export interface EnviadorWhatsApp {
  enviar(mensaje: { celularDestino: string; mensaje: string; tipo: string; citaId: string; eventoId: string }): Promise<void>;
}

export class EnviadorWhatsAppNoConfigurado implements EnviadorWhatsApp {
  async enviar(): Promise<void> {
    const err = new Error('El servicio de mensajería no está configurado.');
    (err as Error & { permanente?: boolean }).permanente = true;
    throw err;
  }
}

/**
 * Procesa un lote de notificaciones pendientes.
 * - intentos cuenta cada intento de envío (incluido el primero).
 * - 5 intentos totales: 1 inicial + 4 reintentos (1/5/15/60 min tras fallos 1-4).
 * - Al agotar intentos queda en "fallida". Mientras espera reintento queda "pendiente".
 * - Error permanente => "fallida" inmediata, sin reintentos.
 * - Toma filas con FOR UPDATE SKIP LOCKED (ver repo) para evitar doble envío entre workers.
 */
export async function procesarLoteNotificaciones(enviador: EnviadorWhatsApp, limite = 20): Promise<{ procesadas: number; enviadas: number; fallidas: number }> {
  const pendientes = await reclamarNotificacionesPendientes(limite);
  let enviadas = 0;
  let fallidas = 0;

  for (const n of pendientes) {
    const intentoNumero = n.intentos + 1; // cuenta este intento (el primero es 1)
    const ahora = new Date();
    try {
      await enviador.enviar({
        celularDestino: n.celularDestino,
        mensaje: n.mensaje,
        tipo: n.tipo,
        citaId: n.citaId,
        eventoId: n.eventoId,
      });
      await db.transaction(async (tx) => {
        await marcarNotificacionEnviada(tx, n.id, { intentos: intentoNumero, enviadoEn: ahora });
      });
      enviadas += 1;
    } catch (error) {
      const permanente = esErrorPermanente(error);
      const limpio = limpiarErrorNotificacion(error);
      const decision = permanente
        ? { estado: 'fallida' as const, proximoIntentoEn: null }
        : proximoIntentoTrasFallo(intentoNumero, ahora);
      await db.transaction(async (tx) => {
        await marcarNotificacionFallida(tx, n.id, {
          intentos: intentoNumero,
          ultimoError: limpio,
          proximoIntentoEn: decision.proximoIntentoEn,
          estado: decision.estado,
        });
      });
      if (decision.estado === 'fallida') fallidas += 1;
      logger.warn({ err: error, notificacionId: n.id, citaId: n.citaId, intento: intentoNumero, permanente, estado: decision.estado }, 'Fallo al enviar notificación');
    }
  }

  return { procesadas: pendientes.length, enviadas, fallidas };
}

// Bloqueo asesor para evitar que dos schedulers/workers ejecuten el mismo ciclo a la vez.
const LOCK_NOTIFICACIONES = 91234001;

export async function cicloNotificaciones(enviador: EnviadorWhatsApp, limite = 20) {
  return conBloqueoAsesor(LOCK_NOTIFICACIONES, async () => {
    return procesarLoteNotificaciones(enviador, limite);
  });
}
