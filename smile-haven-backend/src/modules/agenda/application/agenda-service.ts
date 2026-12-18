import { errores } from '../../../shared/errors/app-error.js';
import {
  aHoraBolivia,
  ahoraUtc,
  rangoDiaBoliviaEnUtc,
} from '../../../shared/time/utc.js';
import { listarProfesionales } from '../../catalogo/index.js';
import { citasDelDia, type CitaDetalle } from '../../citas/index.js';
import { buscarDia, listarHorariosDelDia } from '../infra/agenda-repo.js';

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
  dia: {
    id: string;
    esReservable: boolean;
  } | null;
  profesionales: Awaited<ReturnType<typeof listarProfesionales>>;
  horarios: HorarioAgenda[];
  citas: CitaDetalle[];
  resumen: ResumenAgenda;
}

function resumir(citas: CitaDetalle[]): ResumenAgenda {
  return {
    total: citas.length,
    porConfirmar: citas.filter((cita) => cita.estado === 'por_confirmar').length,
    confirmadas: citas.filter((cita) => cita.estado === 'confirmada').length,
    atendiendo: citas.filter((cita) => cita.estado === 'atendiendo').length,
    completadas: citas.filter((cita) => cita.estado === 'completada').length,
    canceladas: citas.filter((cita) => cita.estado === 'cancelada').length,
  };
}

export async function obtenerAgenda(
  diaIso: string | undefined,
  profesionalId?: string,
): Promise<AgendaDia> {
  const fecha = diaIso ?? aHoraBolivia(ahoraUtc()).fecha;
  const rango = rangoDiaBoliviaEnUtc(fecha);
  if (!rango) throw errores.fechaInvalida();

  const [dia, horarios, citas, profesionales] = await Promise.all([
    buscarDia(fecha),
    listarHorariosDelDia(rango.inicioUtc, rango.finUtc, profesionalId),
    citasDelDia(rango.inicioUtc, rango.finUtc, profesionalId),
    listarProfesionales(),
  ]);

  return {
    fecha,
    dia: dia ? { id: dia.id, esReservable: dia.esReservable } : null,
    profesionales,
    horarios: horarios.map((horario) => ({
      id: horario.id,
      hora: aHoraBolivia(horario.horaInicio).hora,
      profesionalId: horario.profesionalId,
    })),
    citas,
    resumen: resumir(citas),
  };
}

export { listarHorariosDelDia } from '../infra/agenda-repo.js';
