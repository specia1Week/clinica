import { db } from '../../../prisma/db.js';
import { fechaDiaUtc } from '../../../shared/time/utc.js';

export async function buscarDia(diaIso: string) {
  const fecha = fechaDiaUtc(diaIso);
  if (!fecha) return null;
  return db.orm.public.Dia.where({ fecha }).first();
}

export async function listarHorariosDelDia(
  inicioUtc: Date,
  finUtc: Date,
  profesionalId?: string,
) {
  const coleccion = db.orm.public.Horario
    .where((h) => h.horaInicio.gte(inicioUtc))
    .where((h) => h.horaInicio.lt(finUtc));

  const filtrada = profesionalId
    ? coleccion.where({ profesionalId })
    : coleccion;

  return filtrada
    .include('profesional')
    .orderBy((h) => h.horaInicio.asc())
    .all();
}
