import {
  ETIQUETAS_ESTADO,
  horaAMinutos,
  hoyBolivia,
  iniciales,
  minutosAHora,
  type CitaDetalle,
  type EstadoCita,
  type HorarioAgenda,
  type Profesional,
} from '../../lib/agenda';

const PX_POR_MINUTO = 1.3;
const INICIO_MIN = 8 * 60;
const FIN_MIN = 18 * 60;
const ALTO = (FIN_MIN - INICIO_MIN) * PX_POR_MINUTO;

const CLASES_BLOQUE: Record<EstadoCita, string> = {
  por_confirmar:
    'border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/15',
  confirmada:
    'border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/15',
  atendiendo: 'border-sky-500/35 bg-sky-500/10 hover:bg-sky-500/15',
  completada: 'border-border-strong bg-surface-2 hover:bg-surface-2/70',
  cancelada:
    'border-rose-500/30 bg-rose-500/[0.06] opacity-60 hover:opacity-80',
};

function horaActualBolivia(): number {
  const texto = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/La_Paz',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date());
  return horaAMinutos(texto);
}

interface Props {
  dia: string;
  profesionales: Profesional[];
  horarios: HorarioAgenda[];
  citas: CitaDetalle[];
  onSeleccionar: (cita: CitaDetalle) => void;
}

export function AgendaTimeline({
  dia,
  profesionales,
  horarios,
  citas,
  onSeleccionar,
}: Props) {
  const conHorario = new Set(horarios.map((horario) => horario.profesionalId));
  const columnas = profesionales.filter((profesional) => conHorario.has(profesional.id));

  if (columnas.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-surface/60 px-6 py-12 text-center">
        <p className="text-[14px] font-medium text-foreground">
          Este día no tiene horarios generados
        </p>
        <p className="mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed text-muted">
          La agenda se genera por profesional. Elige otro día o revisa la configuración de
          horarios de la clínica.
        </p>
      </div>
    );
  }

  const horas = Array.from(
    { length: (FIN_MIN - INICIO_MIN) / 60 + 1 },
    (_, indice) => INICIO_MIN + indice * 60,
  );
  const ahoraMin = horaActualBolivia();
  const mostrarAhora = dia === hoyBolivia() && ahoraMin >= INICIO_MIN && ahoraMin <= FIN_MIN;

  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <div className="min-w-[760px]">
        <div
          className="grid border-b border-border bg-surface-2/60"
          style={{
            gridTemplateColumns: `58px repeat(${columnas.length}, minmax(190px, 1fr))`,
          }}
        >
          <div className="px-2 py-3 text-[9.5px] font-medium uppercase tracking-[0.14em] text-subtle">
            Hora
          </div>
          {columnas.map((profesional) => (
            <div
              key={profesional.id}
              className="border-l border-border px-3 py-2.5"
            >
              <div className="flex items-center gap-2">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                  {iniciales(profesional.nombre)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-semibold text-foreground">
                    {profesional.nombre}
                  </p>
                  <p className="truncate text-[10px] text-subtle">
                    {profesional.especialidad}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div
          className="grid"
          style={{
            gridTemplateColumns: `58px repeat(${columnas.length}, minmax(190px, 1fr))`,
            height: ALTO,
          }}
        >
          <div className="relative">
            {horas.map((hora) => {
              const esUltima = hora === FIN_MIN;
              return (
                <div
                  key={hora}
                  className={`absolute right-2 text-[10px] tabular-nums text-subtle ${
                    esUltima ? '' : '-translate-y-1/2'
                  }`}
                  style={{
                    top: esUltima
                      ? ALTO - 12
                      : (hora - INICIO_MIN) * PX_POR_MINUTO,
                  }}
                >
                  {minutosAHora(hora)}
                </div>
              );
            })}
            {mostrarAhora && (
              <div
                className="absolute right-1 size-2 -translate-y-1/2 rounded-full bg-primary"
                style={{ top: (ahoraMin - INICIO_MIN) * PX_POR_MINUTO }}
              />
            )}
          </div>

          {columnas.map((profesional) => {
            const citasProfesional = citas.filter(
              (cita) => cita.profesional.id === profesional.id,
            );

            return (
              <div key={profesional.id} className="relative border-l border-border">
                {horas.map((hora) => (
                  <div
                    key={hora}
                    className="absolute inset-x-0 border-t border-border/60"
                    style={{ top: (hora - INICIO_MIN) * PX_POR_MINUTO }}
                  />
                ))}

                <div
                  className="absolute inset-x-0 border-y border-dashed border-border/70 bg-surface-2/40"
                  style={{
                    top: (12 * 60 - INICIO_MIN) * PX_POR_MINUTO,
                    height: (2 * 60) * PX_POR_MINUTO,
                  }}
                >
                  <span className="absolute left-2 top-2 text-[9px] font-medium uppercase tracking-[0.14em] text-subtle/80">
                    Almuerzo
                  </span>
                </div>

                {mostrarAhora && (
                  <div
                    className="pointer-events-none absolute inset-x-0 z-10 border-t border-primary/50"
                    style={{ top: (ahoraMin - INICIO_MIN) * PX_POR_MINUTO }}
                  />
                )}

                {citasProfesional.map((cita) => {
                  const inicio = horaAMinutos(cita.llegada);
                  const top = (inicio - INICIO_MIN) * PX_POR_MINUTO;
                  const alto = Math.max(
                    (cita.duracionMin + cita.margenTotalMin) * PX_POR_MINUTO,
                    54,
                  );
                  const compacta = alto < 88;

                  return (
                    <button
                      key={cita.id}
                      type="button"
                      onClick={() => onSeleccionar(cita)}
                      title={`${cita.paciente.nombreCompleto ?? cita.paciente.nombre} · ${cita.tratamiento.nombre} · ${ETIQUETAS_ESTADO[cita.estado]}`}
                      className={`absolute inset-x-1.5 z-20 overflow-hidden rounded-lg border border-l-[3px] px-2.5 py-1.5 text-left shadow-sm transition-[background-color,opacity] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${CLASES_BLOQUE[cita.estado]} ${
                        cita.estado === 'cancelada' ? 'line-through decoration-rose-400/50' : ''
                      }`}
                      style={{ top, height: alto }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[10.5px] font-semibold tabular-nums text-foreground">
                          {cita.llegada}–{cita.finAtencion}
                        </span>
                        <span className="shrink-0 text-[9px] font-medium uppercase tracking-[0.08em] text-subtle">
                          {cita.codigo}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11.5px] font-medium text-foreground">
                        {cita.paciente.nombreCompleto ?? cita.paciente.nombre}
                      </p>
                      {!compacta && (
                        <p className="mt-0.5 truncate text-[10.5px] text-muted">
                          {cita.tratamiento.nombre}
                        </p>
                      )}
                      <p className="mt-0.5 truncate text-[9.5px] tabular-nums text-subtle">
                        {cita.paciente.celular}
                      </p>
                      {alto > 118 && (
                        <p className="mt-1 truncate text-[9.5px] text-subtle">
                          Llegada {cita.llegada} · inicio {cita.inicioEstimado} · salida{' '}
                          {cita.salida}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
