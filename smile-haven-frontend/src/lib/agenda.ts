export type EstadoCita =
  | 'por_confirmar'
  | 'confirmada'
  | 'atendiendo'
  | 'completada'
  | 'cancelada';

export interface PacienteResumen {
  id: string;
  nombre: string;
  apellido?: string;
  nombreCompleto?: string;
  celular: string;
}

export interface Tratamiento {
  id: string;
  nombre: string;
  duracionMin: number;
  activo?: boolean;
  actualizadoEn?: string | null;
  actualizadoPorCuentaId?: string | null;
}

export interface Profesional {
  id: string;
  nombre: string;
  especialidad: string;
  tratamientos: string[];
}

export interface CitaDetalle {
  id: string;
  codigo: string;
  estado: EstadoCita;
  estadoPrevio: EstadoCita | null;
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
  paciente: PacienteResumen;
  tratamiento: Tratamiento;
  profesional: {
    id: string;
    nombre: string;
    especialidad: string;
  };
  confirmadaEn: string | null;
  canceladaEn: string | null;
  creadoEn: string;
}

export interface ReporteResumen {
  rango: { desde: string; hasta: string };
  porEstado: { por_confirmar: number; confirmada: number; atendiendo: number; completada: number; cancelada: number };
  ocupacion: Array<{ dia: string; minutosAgendados: number; minutosJornada: number; porcentaje: number | null }>;
  porProfesional: Array<{ profesionalId: string; nombre: string; total: number; canceladas: number }>;
  canceladas: number;
}

export interface HorarioAgenda {
  id: string;
  hora: string;
  profesionalId: string;
}

export interface ResumenAgenda {
  total: number;
  porConfirmar: number;
  confirmadas: number;
  atendiendo: number;
  completadas: number;
  canceladas: number;
}

export interface AgendaDia {
  fecha: string;
  dia: { id: string; esReservable: boolean } | null;
  profesionales: Profesional[];
  horarios: HorarioAgenda[];
  citas: CitaDetalle[];
  resumen: ResumenAgenda;
}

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
  tratamiento: Tratamiento;
  duracionMin: number;
  margenTotalMin: number;
  ocupacionMin: number;
  slots: SlotDisponible[];
}

export interface ConflictoCita {
  citaId: string;
  codigo: string;
  llegada: string;
  paciente: string;
  tratamiento: string;
  profesional: string;
}

export interface DetalleConflicto {
  duracionSolicitada: number;
  duracionMaxima: number;
  bloquesEnConflicto: string[];
  conflicto: ConflictoCita | null;
}

export const ESTADOS: EstadoCita[] = [
  'por_confirmar',
  'confirmada',
  'atendiendo',
  'completada',
  'cancelada',
];

export const ETIQUETAS_ESTADO: Record<EstadoCita, string> = {
  por_confirmar: 'Por confirmar',
  confirmada: 'Confirmada',
  atendiendo: 'En atención',
  completada: 'Completada',
  cancelada: 'Cancelada',
};

export const CLASES_ESTADO: Record<EstadoCita, string> = {
  por_confirmar:
    'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  confirmada:
    'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  atendiendo:
    'border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300',
  completada:
    'border-slate-500/20 bg-slate-500/10 text-slate-600 dark:text-slate-300',
  cancelada:
    'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300',
};

export function hoyBolivia(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/La_Paz',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function sumarDiasIso(diaIso: string, dias: number): string {
  const [anio, mes, dia] = diaIso.split('-').map(Number) as [number, number, number];
  const fecha = new Date(Date.UTC(anio, mes - 1, dia + dias, 12));
  return fecha.toISOString().slice(0, 10);
}

export function formatearFechaLarga(diaIso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(diaIso)) return 'Fecha inválida';
  const [anio, mes, dia] = diaIso.split('-').map(Number) as [number, number, number];
  const fecha = new Date(Date.UTC(anio, mes - 1, dia, 12));
  const texto = new Intl.DateTimeFormat('es-BO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(fecha);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function formatearFechaCorta(diaIso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(diaIso)) return 'Fecha inválida';
  const [anio, mes, dia] = diaIso.split('-').map(Number) as [number, number, number];
  const fecha = new Date(Date.UTC(anio, mes - 1, dia, 12));
  return new Intl.DateTimeFormat('es-BO', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(fecha);
}

export function horaAMinutos(hora: string): number {
  const [horas, minutos] = hora.split(':').map(Number) as [number, number];
  return horas * 60 + minutos;
}

export function minutosAHora(minutos: number): string {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return `${String(horas).padStart(2, '0')}:${String(resto).padStart(2, '0')}`;
}

export function esHoy(diaIso: string): boolean {
  return diaIso === hoyBolivia();
}

export function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  return `${partes[0]?.[0] ?? ''}${partes[1]?.[0] ?? ''}`.toUpperCase();
}
