export const ANTICIPACION_RESERVA_MS = 12 * 60 * 60 * 1000;
export const MAXIMO_CITAS_ACTIVAS_FUTURAS = 2;

export function cumpleAnticipacionReserva(inicioLlegada: Date, ahora: Date): boolean {
  return inicioLlegada.getTime() - ahora.getTime() >= ANTICIPACION_RESERVA_MS;
}

export function puedeAgregarCitaActiva(cantidadActual: number): boolean {
  return cantidadActual < MAXIMO_CITAS_ACTIVAS_FUTURAS;
}

export interface ProfesionalDisponible<T> {
  profesionalId: string;
  minutosAgendados: number;
  valor: T;
}

export function elegirProfesionalConMenosAgenda<T>(
  opciones: ProfesionalDisponible<T>[],
): ProfesionalDisponible<T> | null {
  return [...opciones].sort(
    (a, b) => a.minutosAgendados - b.minutosAgendados || a.profesionalId.localeCompare(b.profesionalId),
  )[0] ?? null;
}
