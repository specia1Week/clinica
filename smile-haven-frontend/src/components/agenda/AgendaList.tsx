import {
  CLASES_ESTADO,
  ETIQUETAS_ESTADO,
  type CitaDetalle,
} from '../../lib/agenda';
import { ContactoPaciente } from './ContactoPaciente';

const BORDE_ESTADO: Record<CitaDetalle['estado'], string> = {
  por_confirmar: 'bg-amber-500/70',
  confirmada: 'bg-emerald-500/70',
  atendiendo: 'bg-sky-500/70',
  completada: 'bg-slate-400/60',
  cancelada: 'bg-rose-500/60',
};

interface Props {
  citas: CitaDetalle[];
  onSeleccionar: (cita: CitaDetalle) => void;
}

export function AgendaList({ citas, onSeleccionar }: Props) {
  return (
    <div className="space-y-2">
      {citas.map((cita) => (
        <div
          key={cita.id}
          className={`flex w-full items-stretch gap-0 overflow-hidden rounded-xl border border-border bg-surface transition-colors hover:border-border-strong hover:bg-surface-2 ${
            cita.estado === 'cancelada' ? 'opacity-65' : ''
          }`}
        >
          <span aria-hidden="true" className={`w-1 shrink-0 ${BORDE_ESTADO[cita.estado]}`} />
          <span className="flex w-[78px] shrink-0 flex-col justify-center border-r border-border px-3 py-3 sm:w-[92px]">
            <span className="text-[14px] font-semibold tabular-nums text-foreground">{cita.llegada}</span>
            <span className="mt-0.5 text-[10px] tabular-nums text-subtle">fin {cita.finAtencion}</span>
            <span className="text-[10px] tabular-nums text-subtle">salida {cita.salida}</span>
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => onSeleccionar(cita)}
                className="block max-w-full truncate text-left text-[13.5px] font-semibold text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {cita.paciente.nombreCompleto ?? cita.paciente.nombre}
              </button>
              <span className="mt-1 block truncate text-[11.5px] text-muted">
                {cita.tratamiento.nombre}<span className="text-subtle"> · {cita.profesional.nombre}</span>
              </span>
              <div className="mt-2">
                <ContactoPaciente
                  celular={cita.paciente.celular}
                  nombre={cita.paciente.nombreCompleto ?? cita.paciente.nombre}
                />
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSeleccionar(cita)}
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[9.5px] font-medium uppercase tracking-[0.08em] ${CLASES_ESTADO[cita.estado]}`}
              >
                {ETIQUETAS_ESTADO[cita.estado]}
              </button>
              <span className="text-[10px] font-medium tabular-nums text-subtle">{cita.codigo}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
