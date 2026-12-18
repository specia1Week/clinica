import { db, type DbOrTx, type DbTx } from '../../../shared/db/transaction.js';
import { uuidv7 } from '../../../shared/ids/uuid.js';
import type { EstadoNotificacion } from '../domain/tipos.js';

export interface NotificacionFila {
  id: string;
  citaId: string;
  eventoId: string;
  tipo: string;
  celularDestino: string;
  estado: EstadoNotificacion;
  intentos: number;
  ultimoError: string | null;
  proximoIntentoEn: Date | null;
  creadoEn: Date;
  enviadoEn: Date | null;
  citaCodigo: string;
  pacienteId: string;
  pacienteNombre: string;
  pacienteCelular: string;
}

export interface ListarNotificacionesParams {
  estado?: EstadoNotificacion | undefined;
  citaId?: string | undefined;
  desde: Date;
  hasta: Date;
  limite: number;
  cursor?: { creadoEn: Date; id: string } | undefined;
}

export async function listarNotificaciones(params: ListarNotificacionesParams) {
  // Paginación por cursor (creadoEn desc, id desc). Una sola consulta, sin N+1.
  const estado = params.estado ?? null;
  const citaId = params.citaId ?? null;
  const cursorFecha: Date | null = params.cursor?.creadoEn ?? null;
  const cursorId: string | null = params.cursor?.id ?? null;
  const limite = params.limite + 1;

  const plan = (db as any).raw.sql`
    SELECT n."id", n."citaId", n."eventoId", n."tipo", n."celularDestino", n."estado",
           n."intentos", n."ultimoError", n."proximoIntentoEn", n."creadoEn", n."enviadoEn",
           c."codigo" AS "citaCodigo",
           p."id" AS "pacienteId", p."nombre" AS "pacienteNombre", p."celular" AS "pacienteCelular"
    FROM "public"."Notificacion" n
    JOIN "public"."Cita" c ON c."id" = n."citaId"
    JOIN "public"."Paciente" p ON p."id" = c."pacienteId"
    WHERE n."creadoEn" >= ${params.desde} AND n."creadoEn" < ${params.hasta}
      AND (${estado}::text IS NULL OR n."estado" = ${estado})
      AND (${citaId}::text IS NULL OR n."citaId" = ${citaId})
      AND (${cursorFecha}::timestamptz IS NULL OR (n."creadoEn" < ${cursorFecha} OR (n."creadoEn" = ${cursorFecha} AND n."id" < ${cursorId})))
    ORDER BY n."creadoEn" DESC, n."id" DESC
    LIMIT ${limite}
  `.returnsRow({
    id: 'pg/text@1', citaId: 'pg/text@1', eventoId: 'pg/text@1', tipo: 'pg/text@1',
    celularDestino: 'pg/text@1', estado: 'pg/text@1', intentos: 'pg/int4@1',
    ultimoError: 'pg/text@1', proximoIntentoEn: 'pg/timestamptz-date@1', creadoEn: 'pg/timestamptz-date@1',
    enviadoEn: 'pg/timestamptz-date@1', citaCodigo: 'pg/text@1', pacienteId: 'pg/text@1',
    pacienteNombre: 'pg/text@1', pacienteCelular: 'pg/text@1',
  }).build();

  const filas = await (db as any).query(plan) as unknown as NotificacionFila[];
  const hayMas = filas.length > params.limite;
  const items = hayMas ? filas.slice(0, params.limite) : filas;
  const ultimo = items[items.length - 1];
  return {
    items,
    siguienteCursor: hayMas && ultimo ? { creadoEn: ultimo.creadoEn, id: ultimo.id } : null,
  };
}

export async function ultimosFallidosPorCita(citaIds: string[], executor: DbOrTx = db): Promise<Set<string>> {
  if (citaIds.length === 0) return new Set();
  // Una sola consulta: DISTINCT ON (citaId) ordenado por creadoEn desc para obtener el ?ltimo mensaje por cita.
  const plan = (executor as any).raw.sql`
    SELECT DISTINCT ON ("citaId") "citaId", "estado"
    FROM "public"."Notificacion"
    WHERE "citaId" = ANY(${citaIds}::text[])
    ORDER BY "citaId", "creadoEn" DESC, "id" DESC
  `.returnsRow({ citaId: 'pg/text@1', estado: 'pg/text@1' }).build();
  const filas = await (executor as any).query(plan);
  const fallidas = new Set<string>();
  for (const f of filas as Array<{ citaId: string; estado: string }>) {
    if (f.estado === 'fallida') fallidas.add(f.citaId);
  }
  return fallidas;
}

export async function buscarNotificacionPorEventoId(eventoId: string, executor: DbOrTx = db) {
  return executor.orm.public.Notificacion.where({ eventoId }).first();
}

export async function crearNotificacion(tx: DbTx, datos: {
  citaId: string; eventoId: string; tipo: string; celularDestino: string; mensaje: string;
}) {
  return tx.orm.public.Notificacion.create({
    id: uuidv7(),
    ...datos,
    estado: 'pendiente',
    intentos: 0,
  });
}

export async function marcarNotificacionEnviada(tx: DbTx, id: string, datos: { intentos: number; enviadoEn: Date }) {
  await tx.orm.public.Notificacion.where({ id }).update({
    estado: 'enviada',
    intentos: datos.intentos,
    enviadoEn: datos.enviadoEn,
    ultimoError: null,
    proximoIntentoEn: null,
  });
}

export async function marcarNotificacionFallida(tx: DbTx, id: string, datos: { intentos: number; ultimoError: string; proximoIntentoEn: Date | null; estado: 'pendiente' | 'fallida' }) {
  await tx.orm.public.Notificacion.where({ id }).update({
    intentos: datos.intentos,
    ultimoError: datos.ultimoError,
    proximoIntentoEn: datos.proximoIntentoEn,
    estado: datos.estado,
  });
}

export async function reclamarNotificacionesPendientes(limite: number): Promise<Array<{ id: string; citaId: string; eventoId: string; tipo: string; celularDestino: string; mensaje: string; intentos: number }>> {
  // Reclamo atómico: marca un lease corto en proximoIntentoEn dentro de la MISMA sentencia
  // con FOR UPDATE SKIP LOCKED, evitando doble envío entre workers/instancias.
  // Sigue en estado "pendiente" (solo se pospone el próximo intento mientras se procesa).
  const plan = (db as any).raw.sql`
    WITH tomadas AS (
      SELECT "id" FROM "public"."Notificacion"
      WHERE "estado" = 'pendiente'
        AND ("proximoIntentoEn" IS NULL OR "proximoIntentoEn" <= now())
      ORDER BY "creadoEn" ASC
      FOR UPDATE SKIP LOCKED
      LIMIT ${limite}
    ),
    reclamadas AS (
      UPDATE "public"."Notificacion" n
      SET "proximoIntentoEn" = now() + interval '2 minutes'
      FROM tomadas t
      WHERE n."id" = t."id"
      RETURNING n."id", n."citaId", n."eventoId", n."tipo", n."celularDestino", n."mensaje", n."intentos"
    )
    SELECT * FROM reclamadas
  `.returnsRow({ id: 'pg/text@1', citaId: 'pg/text@1', eventoId: 'pg/text@1', tipo: 'pg/text@1', celularDestino: 'pg/text@1', mensaje: 'pg/text@1', intentos: 'pg/int4@1' }).build();
  return (await (db as any).query(plan)) as any;
}
