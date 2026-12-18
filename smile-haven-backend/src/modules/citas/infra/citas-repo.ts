import { and } from '@prisma/orm-postgres/orm-client';
import type { DbOrTx, DbTx } from '../../../shared/db/transaction.js';
import { db } from '../../../prisma/db.js';
import type { CitaConRelaciones } from '../domain/presentacion.js';
import { bloquesDeOcupacion } from '../domain/tiempos.js';

export async function buscarCitaPorId(
  id: string,
  executor: DbOrTx = db,
): Promise<CitaConRelaciones | null> {
  return executor.orm.public.Cita.where({ id })
    .include('paciente')
    .include('tratamiento')
    .include('profesional')
    .first();
}

export async function listarCitasDelDia(
  inicioUtc: Date,
  finUtc: Date,
  profesionalId?: string,
  executor: DbOrTx = db,
): Promise<CitaConRelaciones[]> {
  const coleccion = executor.orm.public.Cita
    .where((c) => c.inicioEn.gte(inicioUtc))
    .where((c) => c.inicioEn.lt(finUtc));

  const filtrada = profesionalId
    ? coleccion.where({ profesionalId })
    : coleccion;

  return filtrada
    .include('paciente')
    .include('tratamiento')
    .include('profesional')
    .orderBy((c) => c.inicioEn.asc())
    .all();
}

export async function listarCitasDelPaciente(pacienteId: string): Promise<CitaConRelaciones[]> {
  return db.orm.public.Cita.where({ pacienteId })
    .include('paciente')
    .include('tratamiento')
    .include('profesional')
    .orderBy((c) => c.inicioEn.asc())
    .all();
}

export async function crearCita(
  tx: DbTx,
  datos: {
    id: string;
    codigo: string;
    pacienteId: string;
    tratamientoId: string;
    horarioId: string;
    profesionalId: string;
    inicioEn: Date;
    duracionMin: number;
  },
): Promise<void> {
  await tx.orm.public.Cita.create({
    ...datos,
    estado: 'por_confirmar',
  });
}

export async function bloquearCupoDeLlegada(tx: DbTx, inicioEn: Date): Promise<void> {
  const plan = tx.raw.sql`
    SELECT pg_advisory_xact_lock(hashtext(${inicioEn.toISOString()})::bigint)::text AS adquirido
  `.returnsRow({ adquirido: 'pg/text@1' }).build();
  await tx.query(plan);
}

export async function existeCitaActivaEnLlegada(tx: DbTx, inicioEn: Date): Promise<boolean> {
  const cita = await tx.orm.public.Cita
    .where({ inicioEn })
    .where((fila) => fila.estado.neq('cancelada'))
    .first();
  return cita !== null;
}

export async function actualizarCita(
  tx: DbTx,
  id: string,
  datos: {
    estado?: 'por_confirmar' | 'confirmada' | 'atendiendo' | 'completada' | 'cancelada';
    estadoPrevio?: 'por_confirmar' | 'confirmada' | 'atendiendo' | 'completada' | 'cancelada' | null;
    canceladaEn?: Date | null;
    canceladaPorCuentaId?: string | null;
    confirmadaEn?: Date | null;
    atencionIniciadaEn?: Date | null;
    atencionFinalizadaEn?: Date | null;
    horarioId?: string;
    profesionalId?: string;
    inicioEn?: Date;
    duracionMin?: number;
  },
): Promise<void> {
  await tx.orm.public.Cita.where({ id }).update(datos);
}

export async function insertarBloquesDeCita(
  tx: DbTx,
  datos: { citaId: string; profesionalId: string; inicioEn: Date; duracionMin: number },
): Promise<void> {
  const bloques = bloquesDeOcupacion(datos.inicioEn, datos.duracionMin);
  for (const inicio of bloques) {
    await tx.orm.public.CitaBloque.create({
      citaId: datos.citaId,
      inicio,
      profesionalId: datos.profesionalId,
      activo: true,
    });
  }
}

export async function eliminarBloquesDeCita(tx: DbTx, citaId: string): Promise<void> {
  await tx.orm.public.CitaBloque.where({ citaId }).deleteAll();
}

export async function desactivarBloquesDeCita(tx: DbTx, citaId: string): Promise<void> {
  await tx.orm.public.CitaBloque.where({ citaId }).updateAll({ activo: false });
}

export async function reactivarBloquesDeCita(tx: DbTx, citaId: string): Promise<void> {
  await tx.orm.public.CitaBloque.where({ citaId }).updateAll({ activo: true });
}

export async function listarBloquesDeCita(
  citaId: string,
  executor: DbOrTx = db,
): Promise<{ inicio: Date }[]> {
  return executor.orm.public.CitaBloque.where({ citaId })
    .orderBy((b) => b.inicio.asc())
    .all();
}

export async function listarBloquesEnConflicto(
  datos: {
    profesionalId: string;
    bloques: Date[];
    excluirCitaId?: string | undefined;
  },
  executor: DbOrTx = db,
): Promise<{ citaId: string; inicio: Date }[]> {
  if (datos.bloques.length === 0) return [];

  const coleccion = executor.orm.public.CitaBloque.where((b) =>
    and(
      b.profesionalId.eq(datos.profesionalId),
      b.inicio.in(datos.bloques),
      b.activo.eq(true),
      ...(datos.excluirCitaId ? [b.citaId.neq(datos.excluirCitaId)] : []),
    ),
  );

  return coleccion.orderBy((b) => b.inicio.asc()).all();
}

export async function buscarSiguienteBloqueOcupado(
  profesionalId: string,
  desde: Date,
  excluirCitaId?: string,
  executor: DbOrTx = db,
): Promise<{ citaId: string; inicio: Date } | null> {
  const coleccion = executor.orm.public.CitaBloque.where((b) =>
    and(
      b.profesionalId.eq(profesionalId),
      b.activo.eq(true),
      b.inicio.gte(desde),
      ...(excluirCitaId ? [b.citaId.neq(excluirCitaId)] : []),
    ),
  );

  return coleccion.orderBy((b) => b.inicio.asc()).first();
}

export async function buscarHorarioPorId(
  id: string,
  executor: DbOrTx = db,
) {
  return executor.orm.public.Horario.where({ id }).first();
}

export async function buscarTratamientoPorId(
  id: string,
  executor: DbOrTx = db,
) {
  return executor.orm.public.Tratamiento.where({ id }).first();
}

export async function buscarProfesionalPorId(
  id: string,
  executor: DbOrTx = db,
) {
  return executor.orm.public.Profesional.where({ id }).first();
}

export async function profesionalRealizaTratamiento(
  profesionalId: string,
  tratamientoId: string,
  executor: DbOrTx = db,
): Promise<boolean> {
  const fila = await executor.orm.public.ProfesionalTratamiento.where({
    profesionalId,
    tratamientoId,
  }).first();
  return fila !== null;
}

export async function buscarClaveIdempotencia(
  clave: string,
  executor: DbOrTx = db,
) {
  return executor.orm.public.ClaveIdempotencia.where({ clave }).first();
}

export async function crearClaveIdempotencia(
  tx: DbTx,
  datos: {
    clave: string;
    hashSolicitud: string;
    respuesta: string;
    estadoHttp: number;
    expiraEn: Date;
  },
): Promise<void> {
  await tx.orm.public.ClaveIdempotencia.create(datos);
}

export async function eliminarClaveIdempotencia(tx: DbTx, clave: string): Promise<void> {
  await tx.orm.public.ClaveIdempotencia.where({ clave }).delete();
}

