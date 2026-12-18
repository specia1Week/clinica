import { db } from '../../../prisma/db.js';
import { errores } from '../../../shared/errors/app-error.js';
import { rangoDiaBoliviaEnUtc } from '../../../shared/time/utc.js';

function diaIsoHoyBolivia(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
function sumarDiasIso(diaIso: string, dias: number): string {
  const [y,m,d]=diaIso.split('-').map(Number) as [number,number,number];
  return new Date(Date.UTC(y,m-1,d+dias,12)).toISOString().slice(0,10);
}
function listarDias(desde: string, hasta: string): string[] {
  const dias: string[] = [];
  let cur = desde;
  while (cur <= hasta) { dias.push(cur); cur = sumarDiasIso(cur, 1); }
  return dias;
}
function minutosJornada(): number {
  // Mañana 08:00-12:00 (240) + tarde 14:00-18:00 (240) = 480 min por profesional/día.
  return 480;
}

export async function obtenerResumenReportes(entrada: { desde?: string | undefined; hasta?: string | undefined }) {
  const hoy = diaIsoHoyBolivia();
  const desde = entrada.desde ?? sumarDiasIso(hoy, -6);
  const hasta = entrada.hasta ?? hoy;
  const rDesde = rangoDiaBoliviaEnUtc(desde);
  const rHasta = rangoDiaBoliviaEnUtc(hasta);
  if (!rDesde || !rHasta) throw errores.fechaInvalida();
  if (rDesde.inicioUtc > rHasta.inicioUtc) {
    throw errores.rangoInvalido('El rango de fechas es inválido');
  }
  const diasRango = Math.round((rHasta.inicioUtc.getTime() - rDesde.inicioUtc.getTime()) / 86400000) + 1;
  if (diasRango > 90) {
    throw errores.rangoInvalido('El rango máximo es de 90 días');
  }

  const inicio = rDesde.inicioUtc;
  const fin = rHasta.finUtc;

  // "Citas del período por estado": por fecha de inicio (llegada/inicioEn) en rango.
  const citasPeriodo = await db.orm.public.Cita
    .where((c) => c.inicioEn.gte(inicio))
    .where((c) => c.inicioEn.lt(fin))
    .select('id', 'estado', 'inicioEn', 'duracionMin', 'profesionalId')
    .all();

  const porEstado = { por_confirmar: 0, confirmada: 0, atendiendo: 0, completada: 0, cancelada: 0 };
  for (const c of citasPeriodo) {
    const k = c.estado as keyof typeof porEstado;
    if (k in porEstado) porEstado[k] += 1;
  }

  // "Canceladas en el período": por canceladaEn dentro del rango.
  // Nota: citas canceladas antes de la migración pueden tener canceladaEn vacío; se aproxima con actualizadoEn.
  const citasCanceladasRango = await db.orm.public.Cita
    .where({ estado: 'cancelada' })
    .select('id', 'canceladaEn', 'actualizadoEn')
    .all();
  const canceladas = citasCanceladasRango.filter((c) => {
    const marca = c.canceladaEn ?? c.actualizadoEn; // aproximación para datos viejos sin canceladaEn
    return marca !== null && marca >= inicio && marca < fin;
  }).length;

  const dias = listarDias(desde, hasta);
  const profesionales = await db.orm.public.Profesional.select('id', 'nombre').all();
  const jornada = minutosJornada();
  const minutosJornadaTotalPorDia = jornada * Math.max(profesionales.length, 0);

  // Ocupación: minutos agendados de citas NO canceladas (sin márgenes). porcentaje null si minutosJornada==0.
  const ocupacion = dias.map((dia) => {
    const r = rangoDiaBoliviaEnUtc(dia)!;
    const mins = citasPeriodo
      .filter((c) => c.estado !== 'cancelada' && c.inicioEn >= r.inicioUtc && c.inicioEn < r.finUtc)
      .reduce((acc, c) => acc + c.duracionMin, 0);
    const minutosJornadaDia = minutosJornadaTotalPorDia;
    return {
      dia,
      minutosAgendados: mins,
      minutosJornada: minutosJornadaDia,
      porcentaje: minutosJornadaDia === 0 ? null : Math.round((mins / minutosJornadaDia) * 1000) / 10,
    };
  });

  const porProfesional = profesionales.map((p) => {
    const del = citasPeriodo.filter((c) => c.profesionalId === p.id);
    const canceladasProf = del.filter((c) => c.estado === 'cancelada').length; // canceladas dentro de las citas del período (por inicio)
    return { profesionalId: p.id, nombre: p.nombre, total: del.length, canceladas: canceladasProf };
  });

  return {
    rango: { desde, hasta },
    porEstado,
    ocupacion,
    porProfesional,
    canceladas,
  };
}
