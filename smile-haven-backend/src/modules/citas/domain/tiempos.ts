import { aHoraBolivia, sumarMinutos } from '../../../shared/time/utc.js';

/**
 * Reglas de ocupación de la agenda.
 *
 * La cita estándar dura 45 minutos. A esa duración se le suman 30 minutos de
 * margen: 15 para la llegada del paciente y 15 para la salida. El paciente ve
 * la hora de llegada; la atención empieza 15 minutos después.
 */
export const DURACION_ESTANDAR_MIN = 45;
export const MARGEN_LLEGADA_MIN = 15;
export const MARGEN_SALIDA_MIN = 15;
export const MARGEN_TOTAL_MIN = MARGEN_LLEGADA_MIN + MARGEN_SALIDA_MIN;
export const PASO_BLOQUE_MIN = 15;
export const DURACION_MINIMA_MIN = 15;
export const DURACION_MAXIMA_MIN = 240;

export function validarDuracionMin(duracionMin: number): boolean {
  return (
    Number.isInteger(duracionMin) &&
    duracionMin >= DURACION_MINIMA_MIN &&
    duracionMin <= DURACION_MAXIMA_MIN &&
    duracionMin % PASO_BLOQUE_MIN === 0
  );
}

export function minutosDeOcupacion(duracionMin: number): number {
  return duracionMin + MARGEN_TOTAL_MIN;
}

/**
 * Bloques de 15 minutos que ocupa una cita, desde la hora de llegada hasta que
 * termina el margen de salida. La tabla CitaBloque tiene un índice único por
 * profesional y bloque activo: si dos citas se solapan, PostgreSQL rechaza la
 * segunda inserción.
 */
export function bloquesDeOcupacion(inicioEn: Date, duracionMin: number): Date[] {
  const total = minutosDeOcupacion(duracionMin);
  const cantidad = Math.ceil(total / PASO_BLOQUE_MIN);
  return Array.from(
    { length: cantidad },
    (_, indice) => new Date(inicioEn.getTime() + indice * PASO_BLOQUE_MIN * 60_000),
  );
}

function minutosLocales(fecha: Date): number {
  const { hora } = aHoraBolivia(fecha);
  const [horas, minutos] = hora.split(':').map(Number) as [number, number];
  return horas * 60 + minutos;
}

/**
 * La cita completa (atención + margen de salida) debe terminar dentro de la
 * jornada: mañana hasta las 12:00, tarde hasta las 18:00.
 */
export function cabeEnJornada(inicioEn: Date, duracionMin: number): boolean {
  const inicioLocal = aHoraBolivia(inicioEn);
  const fin = sumarMinutos(inicioEn, minutosDeOcupacion(duracionMin));
  const finLocal = aHoraBolivia(fin);
  if (inicioLocal.fecha !== finLocal.fecha) return false;

  const inicioMin = minutosLocales(inicioEn);
  const finMin = minutosLocales(fin);
  if (inicioMin < 12 * 60) return finMin <= 12 * 60;
  if (inicioMin >= 14 * 60) return finMin <= 18 * 60;
  return false;
}
