import { conTransaccion, type DbTx } from '../db/transaction.js';
import { uuidv7 } from '../ids/uuid.js';
import { ahoraUtc } from '../time/utc.js';

export interface NuevoEventoOutbox {
  tipo: string;
  payload: Record<string, unknown>;
}

export interface EventoOutboxPendiente {
  id: string;
  tipo: string;
  payload: string;
  intentos: number;
  creadoEn: Date;
}

/**
 * Registra un evento en la tabla `outbox_evento` dentro de la misma transacción
 * de la operación de dominio. Nunca realiza llamadas externas.
 */
export async function registrarEventoOutbox(
  tx: DbTx,
  evento: NuevoEventoOutbox,
): Promise<string> {
  const id = uuidv7();
  const ahora = ahoraUtc();
  await tx.orm.public.OutboxEvento.create({
    id,
    tipo: evento.tipo,
    payload: JSON.stringify(evento.payload),
    intentos: 0,
    proximoIntentoEn: ahora,
    creadoEn: ahora,
  });
  return id;
}

/**
 * Reclama hasta `limite` eventos pendientes usando bloqueo FOR UPDATE SKIP LOCKED
 * para permitir múltiples workers concurrentes sin procesar dos veces el mismo lote.
 */
export async function procesarLoteOutbox(
  limite: number,
  maxIntentos: number,
  manejador: (evento: EventoOutboxPendiente) => Promise<void>,
): Promise<number> {
  const ahora = ahoraUtc();
  const reclamados = await conTransaccion(async (tx) => {
    const candidatos = await tx.orm.public.OutboxEvento
      .where((e) => e.procesadoEn.isNull())
      .where((e) => e.intentos.lt(maxIntentos))
      .where((e) => e.proximoIntentoEn.lte(ahora))
      .orderBy((e) => e.creadoEn.asc())
      .limit(limite)
      .forUpdate({ skipLocked: true })
      .all();

    if (candidatos.length === 0) return [];

    // Reserva temporalmente para que otro worker no lo tome tras el commit mientras se envía
    const reservaHasta = new Date(ahora.getTime() + 60_000);
    for (const ev of candidatos) {
      await tx.orm.public.OutboxEvento
        .where({ id: ev.id })
        .update({ proximoIntentoEn: reservaHasta });
    }

    return candidatos.map((ev) => ({
      id: ev.id,
      tipo: ev.tipo,
      payload: ev.payload,
      intentos: ev.intentos,
      creadoEn: ev.creadoEn,
    }));
  });

  for (const evento of reclamados) {
    try {
      await manejador(evento);
      await conTransaccion(async (tx) => {
        await tx.orm.public.OutboxEvento
          .where({ id: evento.id })
          .update({
            procesadoEn: ahoraUtc(),
            ultimoError: null,
          });
      });
    } catch (error) {
      const nuevosIntentos = evento.intentos + 1;
      const esperaSegundos = Math.min(300, 2 ** nuevosIntentos * 5);
      const proximoIntentoEn = new Date(ahoraUtc().getTime() + esperaSegundos * 1000);
      const mensaje = error instanceof Error ? error.message.slice(0, 500) : String(error).slice(0, 500);

      await conTransaccion(async (tx) => {
        await tx.orm.public.OutboxEvento
          .where({ id: evento.id })
          .update({
            intentos: nuevosIntentos,
            proximoIntentoEn,
            ultimoError: mensaje,
          });
      });
    }
  }

  return reclamados.length;
}
