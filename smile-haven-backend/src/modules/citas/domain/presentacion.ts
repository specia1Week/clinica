import { aHoraBolivia, sumarMinutos } from '../../../shared/time/utc.js';
import {
  MARGEN_LLEGADA_MIN,
  MARGEN_SALIDA_MIN,
  MARGEN_TOTAL_MIN,
} from './tiempos.js';

export interface CitaConRelaciones {
  id: string;
  codigo: string;
  pacienteId: string;
  tratamientoId: string;
  horarioId: string;
  profesionalId: string;
  inicioEn: Date;
  duracionMin: number;
  estado: string;
  estadoPrevio: string | null;
  canceladaEn: Date | null;
  confirmadaEn: Date | null;
  creadoEn: Date;
  actualizadoEn: Date;
  paciente: {
    id: string;
    nombre: string;
    celular: string;
  };
  tratamiento: {
    id: string;
    nombre: string;
    duracionMin: number;
  };
  profesional: {
    id: string;
    nombre: string;
    especialidad: string;
  };
}

export interface CitaDetalle {
  id: string;
  codigo: string;
  estado: string;
  estadoPrevio: string | null;
  fecha: string;
  horarioId: string;
  duracionMin: number;
  margenLlegadaMin: number;
  margenSalidaMin: number;
  margenTotalMin: number;
  llegada: string;
  inicioEstimado: string;
  finAtencion: string;
  salida: string;
  isoLlegada: string;
  paciente: {
    id: string;
    nombre: string;
    celular: string;
  };
  tratamiento: {
    id: string;
    nombre: string;
    duracionMin: number;
  };
  profesional: {
    id: string;
    nombre: string;
    especialidad: string;
  };
  confirmadaEn: string | null;
  canceladaEn: string | null;
  creadoEn: string;
}

function horaCorta(fecha: Date): string {
  return aHoraBolivia(fecha).hora;
}

export function serializarCita(cita: CitaConRelaciones): CitaDetalle {
  const llegada = aHoraBolivia(cita.inicioEn);
  const inicioEstimado = sumarMinutos(cita.inicioEn, MARGEN_LLEGADA_MIN);
  const finAtencion = sumarMinutos(cita.inicioEn, MARGEN_LLEGADA_MIN + cita.duracionMin);
  const salida = sumarMinutos(cita.inicioEn, MARGEN_TOTAL_MIN + cita.duracionMin);

  return {
    id: cita.id,
    codigo: cita.codigo,
    estado: cita.estado,
    estadoPrevio: cita.estadoPrevio,
    fecha: llegada.fecha,
    horarioId: cita.horarioId,
    duracionMin: cita.duracionMin,
    margenLlegadaMin: MARGEN_LLEGADA_MIN,
    margenSalidaMin: MARGEN_SALIDA_MIN,
    margenTotalMin: MARGEN_TOTAL_MIN,
    llegada: horaCorta(cita.inicioEn),
    inicioEstimado: horaCorta(inicioEstimado),
    finAtencion: horaCorta(finAtencion),
    salida: horaCorta(salida),
    isoLlegada: llegada.isoBolivia,
    paciente: {
      id: cita.paciente.id,
      nombre: cita.paciente.nombre,
      celular: cita.paciente.celular,
    },
    tratamiento: {
      id: cita.tratamiento.id,
      nombre: cita.tratamiento.nombre,
      duracionMin: cita.tratamiento.duracionMin,
    },
    profesional: {
      id: cita.profesional.id,
      nombre: cita.profesional.nombre,
      especialidad: cita.profesional.especialidad,
    },
    confirmadaEn: cita.confirmadaEn?.toISOString() ?? null,
    canceladaEn: cita.canceladaEn?.toISOString() ?? null,
    creadoEn: cita.creadoEn.toISOString(),
  };
}

export interface BloqueOcupado {
  citaId: string;
  inicio: Date;
}

export interface DetalleConflicto {
  duracionSolicitada: number;
  duracionMaxima: number;
  bloquesEnConflicto: string[];
  conflicto: {
    citaId: string;
    codigo: string;
    llegada: string;
    paciente: string;
    tratamiento: string;
    profesional: string;
  } | null;
}
