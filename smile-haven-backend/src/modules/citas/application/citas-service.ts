import { createHash, randomInt } from 'node:crypto';
import { conTransaccion, esViolacionUnica } from '../../../shared/db/transaction.js';
import { AppError, errores } from '../../../shared/errors/app-error.js';
import { uuidv7 } from '../../../shared/ids/uuid.js';
import { aHoraBolivia, ahoraUtc, rangoDiaBoliviaEnUtc, sumarDias } from '../../../shared/time/utc.js';
import {
  DURACION_MAXIMA_MIN,
  DURACION_MINIMA_MIN,
  MARGEN_TOTAL_MIN,
  PASO_BLOQUE_MIN,
  bloquesDeOcupacion,
  cabeEnJornada,
  validarDuracionMin,
} from '../domain/tiempos.js';
import {
  serializarCita,
  type CitaDetalle,
  type DetalleConflicto,
} from '../domain/presentacion.js';
import {
  actualizarCita,
  bloquearCupoDeLlegada,
  buscarClaveIdempotencia,
  buscarCitaPorId,
  buscarHorarioPorId,
  buscarProfesionalPorId,
  buscarSiguienteBloqueOcupado,
  buscarTratamientoPorId,
  crearCita,
  crearClaveIdempotencia,
  existeCitaActivaEnLlegada,
  desactivarBloquesDeCita,
  eliminarBloquesDeCita,
  eliminarClaveIdempotencia,
  insertarBloquesDeCita,
  listarBloquesDeCita,
  listarBloquesEnConflicto,
  listarCitasDelDia,
  profesionalRealizaTratamiento,
  reactivarBloquesDeCita,
  listarCitasDelPaciente,
} from '../infra/citas-repo.js';
import type { ActorAutenticado } from '../../auth/domain/tipos.js';
import { obtenerDisponibilidad } from '../../disponibilidad/application/disponibilidad-service.js';
import {
  cumpleAnticipacionReserva,
  elegirProfesionalConMenosAgenda,
  puedeAgregarCitaActiva,
} from '../domain/reglas-reserva.js';

const ANTICIPACION_MIN_MS = 12 * 60 * 60 * 1000;

function exigirAnticipacion(inicioEn: Date, actor: ActorAutenticado): void {
  if (actor.rol === 'admin') return;
  if (inicioEn.getTime() - ahoraUtc().getTime() < ANTICIPACION_MIN_MS) {
    throw errores.anticipacionInsuficiente();
  }
}

const ALFABETO_CODIGO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function generarCodigoCita(): string {
  let sufijo = '';
  for (let indice = 0; indice < 4; indice++) {
    sufijo += ALFABETO_CODIGO[randomInt(ALFABETO_CODIGO.length)];
  }
  return `SHD-${sufijo}`;
}

function hashSolicitud(entrada: {
  pacienteId: string;
  tratamientoId: string;
  horarioId: string;
  duracionMin?: number | undefined;
}): string {
  return createHash('sha256')
    .update(
      JSON.stringify({
        pacienteId: entrada.pacienteId,
        tratamientoId: entrada.tratamientoId,
        horarioId: entrada.horarioId,
        duracionMin: entrada.duracionMin ?? null,
      }),
    )
    .digest('hex');
}

export interface RespuestaCreacionCita {
  estadoHttp: number;
  cuerpo: CitaDetalle;
  recreada: boolean;
}

export interface ListaCitasPaciente {
  proximas: CitaDetalle[];
  pasadas: CitaDetalle[];
}

export async function citasDePaciente(pacienteId: string): Promise<ListaCitasPaciente> {
  const ahora = ahoraUtc();
  const citas = (await listarCitasDelPaciente(pacienteId)).map(serializarCita);
  return {
    proximas: citas.filter((cita) => Date.parse(cita.isoLlegada) >= ahora.getTime()),
    pasadas: citas.filter((cita) => Date.parse(cita.isoLlegada) < ahora.getTime()),
  };
}

interface ContextoConflicto {
  profesionalId: string;
  inicioEn: Date;
  duracionMin: number;
  excluirCitaId?: string | undefined;
}

async function describirConflicto(contexto: ContextoConflicto): Promise<DetalleConflicto> {
  const bloques = bloquesDeOcupacion(contexto.inicioEn, contexto.duracionMin);
  const conflictos = await listarBloquesEnConflicto({
    profesionalId: contexto.profesionalId,
    bloques,
    excluirCitaId: contexto.excluirCitaId,
  });

  const primero = conflictos[0];
  const citaConflicto = primero ? await buscarCitaPorId(primero.citaId) : null;
  const siguiente = await buscarSiguienteBloqueOcupado(
    contexto.profesionalId,
    contexto.inicioEn,
    contexto.excluirCitaId,
  );

  let duracionMaxima = DURACION_MAXIMA_MIN;
  if (siguiente) {
    const minutosHasta = Math.floor(
      (siguiente.inicio.getTime() - contexto.inicioEn.getTime()) / 60_000,
    );
    const candidata =
      Math.floor((minutosHasta - MARGEN_TOTAL_MIN) / PASO_BLOQUE_MIN) * PASO_BLOQUE_MIN;
    duracionMaxima = Math.max(
      DURACION_MINIMA_MIN,
      Math.min(DURACION_MAXIMA_MIN, candidata),
    );
  }

  return {
    duracionSolicitada: contexto.duracionMin,
    duracionMaxima,
    bloquesEnConflicto: conflictos.map((bloque) => bloque.inicio.toISOString()),
    conflicto: citaConflicto
      ? {
          citaId: citaConflicto.id,
          codigo: citaConflicto.codigo,
          llegada: citaConflicto.inicioEn.toISOString(),
          paciente: citaConflicto.paciente.nombre,
          tratamiento: citaConflicto.tratamiento.nombre,
          profesional: citaConflicto.profesional.nombre,
        }
      : null,
  };
}

export async function crearCitaParaPaciente(
  entrada: {
    pacienteId: string;
    tratamientoId: string;
    horarioId: string;
    duracionMin?: number | undefined;
    actor?: ActorAutenticado | undefined;
  },
  claveIdempotencia: string,
): Promise<RespuestaCreacionCita> {
  const hash = hashSolicitud(entrada);
  const ahora = ahoraUtc();
  let contextoConflicto: ContextoConflicto | null = null;

  try {
    return await conTransaccion<RespuestaCreacionCita>(async (tx) => {
      const existente = await buscarClaveIdempotencia(claveIdempotencia, tx);
      if (existente) {
        if (existente.hashSolicitud !== hash) {
          throw errores.claveIdempotenciaEnConflicto();
        }
        if (existente.expiraEn.getTime() > ahora.getTime()) {
          return {
            estadoHttp: existente.estadoHttp,
            cuerpo: JSON.parse(existente.respuesta) as CitaDetalle,
            recreada: true,
          };
        }
        await eliminarClaveIdempotencia(tx, claveIdempotencia);
      }

      const paciente = await tx.orm.public.Paciente.where({ id: entrada.pacienteId })
        .forUpdate()
        .first();
      if (!paciente) {
        throw errores.noEncontrado('El paciente no existe');
      }

      const tratamiento = await buscarTratamientoPorId(entrada.tratamientoId, tx);
      if (!tratamiento) {
        throw errores.noEncontrado('El tratamiento no existe');
      }
      if (!tratamiento.activo) {
        throw errores.validacion('El tratamiento no está disponible');
      }

      let horario = await buscarHorarioPorId(entrada.horarioId, tx);
      if (!horario) {
        throw errores.noEncontrado('El horario no existe');
      }

      if (entrada.actor?.rol === 'paciente') {
        const ahoraSolicitud = ahoraUtc();
        if (!cumpleAnticipacionReserva(horario.horaInicio, ahoraSolicitud)) {
          throw errores.anticipacionInsuficiente();
        }
        await bloquearCupoDeLlegada(tx, horario.horaInicio);
        if (await existeCitaActivaEnLlegada(tx, horario.horaInicio)) {
          throw errores.horarioNoDisponible();
        }
        const fechaLocal = aHoraBolivia(horario.horaInicio).fecha;
        const rangoDia = rangoDiaBoliviaEnUtc(fechaLocal);
        if (!rangoDia) throw errores.fechaInvalida();
        const [disponibilidad, citasDia] = await Promise.all([
          obtenerDisponibilidad({ dia: fechaLocal, tratamientoId: entrada.tratamientoId }),
          listarCitasDelDia(rangoDia.inicioUtc, rangoDia.finUtc, undefined, tx),
        ]);
        const horaSolicitada = aHoraBolivia(horario.horaInicio).hora;
        const opciones = disponibilidad.slots
          .filter((slot) => slot.hora === horaSolicitada)
          .map((slot) => ({
            profesionalId: slot.profesional.id,
            minutosAgendados: citasDia
              .filter((cita) => cita.profesionalId === slot.profesional.id && cita.estado !== 'cancelada')
              .reduce((total, cita) => total + cita.duracionMin, 0),
            valor: slot,
          }));
        const asignacion = elegirProfesionalConMenosAgenda(opciones);
        if (!asignacion) throw errores.horarioNoDisponible();
        horario = (await buscarHorarioPorId(asignacion.valor.horarioId, tx)) ?? horario;

        const futurasActivas = await tx.orm.public.Cita
          .where({ pacienteId: paciente.id })
          .where((cita) => cita.inicioEn.gt(ahoraSolicitud))
          .all();
        const cantidadActiva = futurasActivas.filter(
          (cita) => cita.estado === 'por_confirmar' || cita.estado === 'confirmada',
        ).length;
        if (!puedeAgregarCitaActiva(cantidadActiva)) {
          throw errores.limiteCitasActivas();
        }
      }

      const profesional = await buscarProfesionalPorId(horario.profesionalId, tx);
      if (!profesional) {
        throw errores.noEncontrado('El profesional no existe');
      }

      const asignado = await profesionalRealizaTratamiento(
        horario.profesionalId,
        tratamiento.id,
        tx,
      );
      if (!asignado) {
        throw errores.validacion(
          'El profesional seleccionado no realiza ese tratamiento',
        );
      }

      const duracionMin = entrada.duracionMin ?? tratamiento.duracionMin;
      if (!validarDuracionMin(duracionMin)) {
        throw errores.validacion(
          `La duración debe ser múltiplo de ${PASO_BLOQUE_MIN} y estar entre ${DURACION_MINIMA_MIN} y ${DURACION_MAXIMA_MIN} minutos`,
        );
      }
      if (!cabeEnJornada(horario.horaInicio, duracionMin)) {
        throw errores.validacion(
          'La cita no cabe en la jornada del profesional con el margen de llegada y salida',
        );
      }

      contextoConflicto = {
        profesionalId: horario.profesionalId,
        inicioEn: horario.horaInicio,
        duracionMin,
      };

      const id = uuidv7();
      const codigo = generarCodigoCita();
      await crearCita(tx, {
        id,
        codigo,
        pacienteId: paciente.id,
        tratamientoId: tratamiento.id,
        horarioId: horario.id,
        profesionalId: horario.profesionalId,
        inicioEn: horario.horaInicio,
        duracionMin,
      });

      await insertarBloquesDeCita(tx, {
        citaId: id,
        profesionalId: horario.profesionalId,
        inicioEn: horario.horaInicio,
        duracionMin,
      });


      const cita = await buscarCitaPorId(id, tx);
      if (!cita) {
        throw errores.errorInterno('No se pudo leer la cita recién creada');
      }
      const cuerpo = serializarCita(cita);

      await crearClaveIdempotencia(tx, {
        clave: claveIdempotencia,
        hashSolicitud: hash,
        respuesta: JSON.stringify(cuerpo),
        estadoHttp: 201,
        expiraEn: sumarDias(ahora, 1),
      });

      return { estadoHttp: 201, cuerpo, recreada: false };
    });
  } catch (error) {
    if (error instanceof AppError) throw error;

    if (
      esViolacionUnica(error, 'cita_bloque_activo_unique') ||
      esViolacionUnica(error, 'cita_horario_activo_unique')
    ) {
      const detalles = contextoConflicto
        ? await describirConflicto(contextoConflicto)
        : undefined;
      throw errores.horarioNoDisponible(detalles);
    }

    if (esViolacionUnica(error, 'ClaveIdempotencia_pkey')) {
      const existente = await buscarClaveIdempotencia(claveIdempotencia);
      if (existente && existente.hashSolicitud === hash) {
        return {
          estadoHttp: existente.estadoHttp,
          cuerpo: JSON.parse(existente.respuesta) as CitaDetalle,
          recreada: true,
        };
      }
      throw errores.claveIdempotenciaEnConflicto();
    }

    throw error;
  }
}

export async function confirmarCita(
  id: string,
  entrada: { duracionMin?: number | undefined; actor: ActorAutenticado },
): Promise<CitaDetalle> {
  void entrada.actor;
  const ahora = ahoraUtc();
  let contextoConflicto: ContextoConflicto | null = null;

  try {
    return await conTransaccion(async (tx) => {
      const cita = await tx.orm.public.Cita.where({ id }).forUpdate().first();
      if (!cita) throw errores.citaNoEncontrada();
      if (cita.estado === 'cancelada' || cita.estado === 'completada') {
        throw errores.conflictoEstado('No se puede confirmar una cita cancelada o completada');
      }

      const duracionMin = entrada.duracionMin ?? cita.duracionMin;
      if (!validarDuracionMin(duracionMin)) {
        throw errores.validacion(
          `La duración debe ser múltiplo de ${PASO_BLOQUE_MIN} y estar entre ${DURACION_MINIMA_MIN} y ${DURACION_MAXIMA_MIN} minutos`,
        );
      }
      if (!cabeEnJornada(cita.inicioEn, duracionMin)) {
        throw errores.validacion(
          'La duración ajustada no cabe en la jornada del profesional',
        );
      }

      contextoConflicto = {
        profesionalId: cita.profesionalId,
        inicioEn: cita.inicioEn,
        duracionMin,
        excluirCitaId: id,
      };

      if (duracionMin !== cita.duracionMin) {
        await eliminarBloquesDeCita(tx, id);
        await insertarBloquesDeCita(tx, {
          citaId: id,
          profesionalId: cita.profesionalId,
          inicioEn: cita.inicioEn,
          duracionMin,
        });
      }

      await actualizarCita(tx, id, {
        estado: 'confirmada',
        confirmadaEn: cita.confirmadaEn ?? ahora,
        duracionMin,
      });


      const actualizada = await buscarCitaPorId(id, tx);
      if (!actualizada) throw errores.errorInterno('No se pudo leer la cita confirmada');
      return serializarCita(actualizada);
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (
      esViolacionUnica(error, 'cita_bloque_activo_unique') ||
      esViolacionUnica(error, 'cita_horario_activo_unique')
    ) {
      const detalles = contextoConflicto
        ? await describirConflicto(contextoConflicto)
        : undefined;
      throw errores.ajusteEnConflicto(detalles);
    }
    throw error;
  }
}

export async function reprogramarCita(
  id: string,
  horarioId: string,
  actor: ActorAutenticado,
): Promise<CitaDetalle> {
  let contextoConflicto: ContextoConflicto | null = null;

  try {
    return await conTransaccion(async (tx) => {
      const cita = await tx.orm.public.Cita.where({ id }).forUpdate().first();
      if (!cita) throw errores.citaNoEncontrada();
      if (cita.estado !== 'por_confirmar' && cita.estado !== 'confirmada') {
        throw errores.conflictoEstado(
          'Solo se pueden reprogramar citas por confirmar o confirmadas',
        );
      }
      exigirAnticipacion(cita.inicioEn, actor);

      const horario = await buscarHorarioPorId(horarioId, tx);
      if (!horario) throw errores.noEncontrado('El horario no existe');

      const asignado = await profesionalRealizaTratamiento(
        horario.profesionalId,
        cita.tratamientoId,
        tx,
      );
      if (!asignado) {
        throw errores.validacion(
          'El profesional del nuevo horario no realiza ese tratamiento',
        );
      }
      if (!cabeEnJornada(horario.horaInicio, cita.duracionMin)) {
        throw errores.validacion(
          'La cita no cabe en la jornada del profesional con el margen de llegada y salida',
        );
      }

      contextoConflicto = {
        profesionalId: horario.profesionalId,
        inicioEn: horario.horaInicio,
        duracionMin: cita.duracionMin,
        excluirCitaId: id,
      };

      await eliminarBloquesDeCita(tx, id);
      await insertarBloquesDeCita(tx, {
        citaId: id,
        profesionalId: horario.profesionalId,
        inicioEn: horario.horaInicio,
        duracionMin: cita.duracionMin,
      });

      await actualizarCita(tx, id, {
        horarioId: horario.id,
        profesionalId: horario.profesionalId,
        inicioEn: horario.horaInicio,
      });


      const actualizada = await buscarCitaPorId(id, tx);
      if (!actualizada) throw errores.errorInterno('No se pudo leer la cita reprogramada');
      return serializarCita(actualizada);
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (
      esViolacionUnica(error, 'cita_bloque_activo_unique') ||
      esViolacionUnica(error, 'cita_horario_activo_unique')
    ) {
      const detalles = contextoConflicto
        ? await describirConflicto(contextoConflicto)
        : undefined;
      throw errores.ajusteEnConflicto(detalles);
    }
    throw error;
  }
}

export async function cancelarCita(
  id: string,
  actor: ActorAutenticado,
  pacientePropietarioId?: string,
): Promise<CitaDetalle> {
  const ahora = ahoraUtc();

  return conTransaccion(async (tx) => {
    const cita = await tx.orm.public.Cita.where({ id }).forUpdate().first();
    if (!cita) throw errores.citaNoEncontrada();
    if (pacientePropietarioId && cita.pacienteId !== pacientePropietarioId) {
      throw errores.citaNoEncontrada();
    }
    if (cita.estado === 'completada') {
      throw errores.conflictoEstado('No se puede cancelar una cita completada');
    }
    exigirAnticipacion(cita.inicioEn, actor);

    if (cita.estado !== 'cancelada') {
      await desactivarBloquesDeCita(tx, id);
      await actualizarCita(tx, id, {
        estado: 'cancelada',
        estadoPrevio: cita.estado,
        canceladaEn: ahora,
        canceladaPorCuentaId: actor.cuentaId,
      });
    }

    const actualizada = await buscarCitaPorId(id, tx);
    if (!actualizada) throw errores.errorInterno('No se pudo leer la cita cancelada');
    return serializarCita(actualizada);
  });
}

export async function deshacerCancelacion(id: string, _opciones: { actor: ActorAutenticado }): Promise<CitaDetalle> {
  let contextoConflicto: ContextoConflicto | null = null;

  try {
    return await conTransaccion(async (tx) => {
      const cita = await tx.orm.public.Cita.where({ id }).forUpdate().first();
      if (!cita) throw errores.citaNoEncontrada();
      if (cita.estado !== 'cancelada' || !cita.estadoPrevio) {
        throw errores.conflictoEstado('La cita no tiene una cancelación que deshacer');
      }

      contextoConflicto = {
        profesionalId: cita.profesionalId,
        inicioEn: cita.inicioEn,
        duracionMin: cita.duracionMin,
        excluirCitaId: id,
      };

      const bloques = await listarBloquesDeCita(id, tx);
      if (bloques.length === 0) {
        await insertarBloquesDeCita(tx, {
          citaId: id,
          profesionalId: cita.profesionalId,
          inicioEn: cita.inicioEn,
          duracionMin: cita.duracionMin,
        });
      } else {
        await reactivarBloquesDeCita(tx, id);
      }

      await actualizarCita(tx, id, {
        estado: cita.estadoPrevio,
        estadoPrevio: null,
        canceladaEn: null,
      });


      const actualizada = await buscarCitaPorId(id, tx);
      if (!actualizada) throw errores.errorInterno('No se pudo leer la cita restaurada');
      return serializarCita(actualizada);
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (esViolacionUnica(error, 'cita_bloque_activo_unique')) {
      const detalles = contextoConflicto
        ? await describirConflicto(contextoConflicto)
        : undefined;
      throw errores.ajusteEnConflicto(detalles);
    }
    throw error;
  }
}

export async function iniciarAtencion(id: string): Promise<CitaDetalle> {
  return conTransaccion(async (tx) => {
    const cita = await tx.orm.public.Cita.where({ id }).forUpdate().first();
    if (!cita) throw errores.citaNoEncontrada();
    if (cita.estado === 'cancelada' || cita.estado === 'completada') {
      throw errores.conflictoEstado('No se puede iniciar una cita cancelada o completada');
    }

    if (cita.estado !== 'atendiendo') {
      const ahora = ahoraUtc();
      await actualizarCita(tx, id, { estado: 'atendiendo', atencionIniciadaEn: ahora });
    }

    const actualizada = await buscarCitaPorId(id, tx);
    if (!actualizada) throw errores.errorInterno('No se pudo leer la cita');
    return serializarCita(actualizada);
  });
}

export async function finalizarAtencion(id: string): Promise<CitaDetalle> {
  return conTransaccion(async (tx) => {
    const cita = await tx.orm.public.Cita.where({ id }).forUpdate().first();
    if (!cita) throw errores.citaNoEncontrada();
    if (cita.estado !== 'atendiendo' && cita.estado !== 'completada') {
      throw errores.conflictoEstado('La cita debe estar en atención para completarse');
    }

    if (cita.estado !== 'completada') {
      const ahora = ahoraUtc();
      await actualizarCita(tx, id, { estado: 'completada', atencionFinalizadaEn: ahora });
    }

    const actualizada = await buscarCitaPorId(id, tx);
    if (!actualizada) throw errores.errorInterno('No se pudo leer la cita');
    return serializarCita(actualizada);
  });
}

export async function obtenerCita(id: string): Promise<CitaDetalle> {
  const cita = await buscarCitaPorId(id);
  if (!cita) throw errores.citaNoEncontrada();
  return serializarCita(cita);
}

export async function obtenerCitaDePaciente(id: string, pacienteId: string): Promise<CitaDetalle> {
  const cita = await buscarCitaPorId(id);
  if (!cita || cita.pacienteId !== pacienteId) throw errores.citaNoEncontrada();
  return serializarCita(cita);
}

export async function citasDelDia(
  inicioUtc: Date,
  finUtc: Date,
  profesionalId?: string,
): Promise<CitaDetalle[]> {
  const citas = await listarCitasDelDia(inicioUtc, finUtc, profesionalId);
  return citas.map((cita) => serializarCita(cita));
}

