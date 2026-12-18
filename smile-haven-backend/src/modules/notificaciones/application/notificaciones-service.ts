import { rangoDiaBoliviaEnUtc } from '../../../shared/time/utc.js';
import { errores } from '../../../shared/errors/app-error.js';
import type { EstadoNotificacion } from '../domain/tipos.js';
import { listarNotificaciones } from '../infra/notificaciones-repo.js';

export interface NotificacionDto {
  id: string;
  citaId: string;
  citaCodigo: string;
  tipo: string;
  estado: EstadoNotificacion;
  paciente: { id: string; nombre: string; celular: string };
  intentos: number;
  ultimoError: string | null;
  proximoIntentoEn: string | null;
  creadoEn: string;
  enviadoEn: string | null;
}

function codificarCursor(c: { creadoEn: Date; id: string }): string {
  return Buffer.from(JSON.stringify({ c: c.creadoEn.toISOString(), i: c.id })).toString('base64url');
}
function decodificarCursor(raw: string | undefined): { creadoEn: Date; id: string } | undefined {
  if (!raw) return undefined;
  try {
    const p = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')) as { c?: unknown; i?: unknown };
    if (typeof p.c !== 'string' || typeof p.i !== 'string') throw new Error('bad');
    const d = new Date(p.c);
    if (Number.isNaN(d.getTime())) throw new Error('bad');
    return { creadoEn: d, id: p.i };
  } catch {
    throw errores.validacion('Cursor de paginación inválido');
  }
}

function diaIsoHoyBolivia(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
function sumarDiasIso(diaIso: string, dias: number): string {
  const [y,m,d]=diaIso.split('-').map(Number) as [number,number,number];
  return new Date(Date.UTC(y,m-1,d+dias,12)).toISOString().slice(0,10);
}

export async function consultarNotificaciones(entrada: {
  estado?: EstadoNotificacion | undefined;
  citaId?: string | undefined;
  desde?: string | undefined;
  hasta?: string | undefined;
  cursor?: string | undefined;
  limite?: number | undefined;
}) {
  const hoy = diaIsoHoyBolivia();
  const desdeDia = entrada.desde ?? sumarDiasIso(hoy, -6); // últimos 7 días por defecto
  const hastaDia = entrada.hasta ?? hoy;
  const rangoDesde = rangoDiaBoliviaEnUtc(desdeDia);
  const rangoHasta = rangoDiaBoliviaEnUtc(hastaDia);
  if (!rangoDesde || !rangoHasta) throw errores.fechaInvalida();
  if (rangoDesde.inicioUtc > rangoHasta.inicioUtc) throw errores.validacion('El rango de fechas es inválido');
  // máximo 90 días
  const dias = Math.round((rangoHasta.inicioUtc.getTime() - rangoDesde.inicioUtc.getTime()) / 86400000) + 1;
  if (dias > 90) throw errores.validacion('El rango máximo es de 90 días');

  const limite = Math.min(Math.max(entrada.limite ?? 25, 1), 100);
  const { items, siguienteCursor } = await listarNotificaciones({
    estado: entrada.estado,
    citaId: entrada.citaId,
    desde: rangoDesde.inicioUtc,
    hasta: rangoHasta.finUtc, // [desde, hasta+1dia)
    limite,
    cursor: decodificarCursor(entrada.cursor),
  });

  const datos: NotificacionDto[] = items.map((n) => ({
    id: n.id,
    citaId: n.citaId,
    citaCodigo: n.citaCodigo,
    tipo: n.tipo,
    estado: n.estado,
    paciente: { id: n.pacienteId, nombre: n.pacienteNombre, celular: n.pacienteCelular },
    intentos: n.intentos,
    ultimoError: n.ultimoError ?? null,
    proximoIntentoEn: n.proximoIntentoEn ? n.proximoIntentoEn.toISOString() : null,
    creadoEn: n.creadoEn.toISOString(),
    enviadoEn: n.enviadoEn ? n.enviadoEn.toISOString() : null,
  }));

  return {
    items: datos,
    siguienteCursor: siguienteCursor ? codificarCursor(siguienteCursor) : null,
  };
}
