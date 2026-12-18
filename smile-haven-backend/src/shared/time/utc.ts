const BOLIVIA_OFFSET_MS = -4 * 60 * 60 * 1000;
const DIA_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export function ahoraUtc(): Date {
  return new Date();
}

export function sumarMinutos(fecha: Date, minutos: number): Date {
  return new Date(fecha.getTime() + minutos * 60_000);
}

export function sumarDias(fecha: Date, dias: number): Date {
  return new Date(fecha.getTime() + dias * 24 * 60 * 60_000);
}

/**
 * Valida y convierte una fecha calendario YYYY-MM-DD a medianoche UTC (00:00:00.000Z),
 * usada para anclar registros de `Dia.fecha`.
 */
export function fechaDiaUtc(diaIso: string): Date | null {
  const match = DIA_REGEX.exec(diaIso.trim());
  if (!match) return null;

  const anio = Number(match[1]);
  const mes = Number(match[2]);
  const dia = Number(match[3]);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia, 0, 0, 0, 0));

  if (
    fecha.getUTCFullYear() !== anio ||
    fecha.getUTCMonth() !== mes - 1 ||
    fecha.getUTCDate() !== dia
  ) {
    return null;
  }

  return fecha;
}

/**
 * Rango UTC [inicioUtc, finUtc) correspondiente al día calendario en Bolivia (UTC-4).
 */
export function rangoDiaBoliviaEnUtc(diaIso: string): { inicioUtc: Date; finUtc: Date } | null {
  const baseUtc = fechaDiaUtc(diaIso);
  if (!baseUtc) return null;
  const inicioUtc = new Date(baseUtc.getTime() - BOLIVIA_OFFSET_MS);
  const finUtc = sumarDias(inicioUtc, 1);
  return { inicioUtc, finUtc };
}

/**
 * Convierte un instante UTC a representación local de Bolivia (UTC-4) solo para mostrar.
 */
export function aHoraBolivia(fechaUtc: Date): {
  fecha: string;
  hora: string;
  isoBolivia: string;
} {
  const desplazada = new Date(fechaUtc.getTime() + BOLIVIA_OFFSET_MS);
  const iso = desplazada.toISOString();
  const fecha = iso.slice(0, 10);
  const hora = iso.slice(11, 16);
  return {
    fecha,
    hora,
    isoBolivia: `${iso.slice(0, 19)}-04:00`,
  };
}
