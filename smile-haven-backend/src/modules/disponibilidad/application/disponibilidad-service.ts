import { and } from '@prisma/orm-postgres/orm-client';
import { db } from '../../../prisma/db.js';
import { errores } from '../../../shared/errors/app-error.js';
import {
  aHoraBolivia,
  rangoDiaBoliviaEnUtc,
  sumarMinutos,
} from '../../../shared/time/utc.js';
import { listarHorariosDelDia } from '../../agenda/index.js';
import {
  MARGEN_LLEGADA_MIN,
  MARGEN_TOTAL_MIN,
  bloquesDeOcupacion,
  cabeEnJornada,
  minutosDeOcupacion,
} from '../../citas/domain/tiempos.js';

export interface SlotDisponible {
  horarioId: string;
  hora: string;
  inicioEstimado: string;
  finAtencion: string;
  salida: string;
  profesional: {
    id: string;
    nombre: string;
    especialidad: string;
  };
}

export interface DisponibilidadDia {
  fecha: string;
  tratamiento: {
    id: string;
    nombre: string;
    duracionMin: number;
  };
  duracionMin: number;
  margenTotalMin: number;
  ocupacionMin: number;
  slots: SlotDisponible[];
}

export async function obtenerDisponibilidad(entrada: {
  dia: string;
  tratamientoId: string;
  profesionalId?: string | undefined;
  excluirCitaId?: string | undefined;
}): Promise<DisponibilidadDia> {
  const rango = rangoDiaBoliviaEnUtc(entrada.dia);
  if (!rango) throw errores.fechaInvalida();

  const tratamiento = await db.orm.public.Tratamiento.where({
    id: entrada.tratamientoId,
  }).first();
  if (!tratamiento) throw errores.noEncontrado('El tratamiento no existe');
  if (!tratamiento.activo) throw errores.validacion('El tratamiento no está disponible');

  const [horarios, asignaciones] = await Promise.all([
    listarHorariosDelDia(rango.inicioUtc, rango.finUtc, entrada.profesionalId),
    db.orm.public.ProfesionalTratamiento.where({
      tratamientoId: tratamiento.id,
    }).all(),
  ]);

  const profesionalesHabilitados = new Set(
    asignaciones.map((asignacion) => asignacion.profesionalId),
  );
  const profesionalesDelDia = [
    ...new Set(horarios.map((horario) => horario.profesionalId)),
  ];

  const bloquesOcupados = await db.orm.public.CitaBloque.where((b) =>
    and(
      b.activo.eq(true),
      b.profesionalId.in(profesionalesDelDia),
      b.inicio.gte(rango.inicioUtc),
      b.inicio.lt(rango.finUtc),
    ),
  ).all();

  const ocupados = new Set(
    bloquesOcupados
      .filter((bloque) => bloque.citaId !== entrada.excluirCitaId)
      .map((bloque) => `${bloque.profesionalId}|${bloque.inicio.toISOString()}`),
  );

  const slots: SlotDisponible[] = [];
  for (const horario of horarios) {
    if (!profesionalesHabilitados.has(horario.profesionalId)) continue;
    if (!cabeEnJornada(horario.horaInicio, tratamiento.duracionMin)) continue;

    const bloques = bloquesDeOcupacion(horario.horaInicio, tratamiento.duracionMin);
    const ocupado = bloques.some((bloque) =>
      ocupados.has(`${horario.profesionalId}|${bloque.toISOString()}`),
    );
    if (ocupado) continue;

    const inicioEstimado = sumarMinutos(horario.horaInicio, MARGEN_LLEGADA_MIN);
    const finAtencion = sumarMinutos(
      horario.horaInicio,
      MARGEN_LLEGADA_MIN + tratamiento.duracionMin,
    );
    const salida = sumarMinutos(
      horario.horaInicio,
      MARGEN_TOTAL_MIN + tratamiento.duracionMin,
    );

    slots.push({
      horarioId: horario.id,
      hora: aHoraBolivia(horario.horaInicio).hora,
      inicioEstimado: aHoraBolivia(inicioEstimado).hora,
      finAtencion: aHoraBolivia(finAtencion).hora,
      salida: aHoraBolivia(salida).hora,
      profesional: {
        id: horario.profesional.id,
        nombre: horario.profesional.nombre,
        especialidad: horario.profesional.especialidad,
      },
    });
  }

  return {
    fecha: entrada.dia,
    tratamiento: {
      id: tratamiento.id,
      nombre: tratamiento.nombre,
      duracionMin: tratamiento.duracionMin,
    },
    duracionMin: tratamiento.duracionMin,
    margenTotalMin: MARGEN_TOTAL_MIN,
    ocupacionMin: minutosDeOcupacion(tratamiento.duracionMin),
    slots,
  };
}

