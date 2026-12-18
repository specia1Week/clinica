import { useEffect, useMemo, useState } from 'react';
import {
  ApiError,
  cancelarCita,
  confirmarCita,
  deshacerCancelacion,
  finalizarAtencion,
  iniciarAtencion,
  obtenerDisponibilidad,
  reprogramarCita,
} from '../../lib/api';
import {
  CLASES_ESTADO,
  ETIQUETAS_ESTADO,
  formatearFechaLarga,
  iniciales,
  type CitaDetalle,
  type DetalleConflicto,
  type DisponibilidadDia,
} from '../../lib/agenda';
import { mensajeDeError } from '../../lib/errors';
import {
  IconoCalendario,
  IconoCheck,
  IconoCerrar,
  IconoReloj,
  IconoUsuario,
} from '../icons';
import { ContactoPaciente } from './ContactoPaciente';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Drawer } from '../ui/Drawer';

const DURACIONES = [15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 180, 210, 240];

interface Props {
  cita: CitaDetalle;
  onCerrar: () => void;
  onActualizada: (cita: CitaDetalle) => void;
  rol: 'recepcion' | 'profesional' | 'admin';
}

export function CitaDrawer({ cita, onCerrar, onActualizada, rol }: Props) {
  const esAdmin = rol === 'admin';
  const limiteAccion = new Date(cita.isoLlegada).getTime() - 12 * 60 * 60 * 1000;
  const puedeGestionarTiempo = esAdmin || Date.now() < limiteAccion;
  const [duracion, setDuracion] = useState(cita.duracionMin);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [conflicto, setConflicto] = useState<DetalleConflicto | null>(null);
  const [confirmarCancelacion, setConfirmarCancelacion] = useState(false);
  const [reprogramando, setReprogramando] = useState(false);
  const [diaReprogramacion, setDiaReprogramacion] = useState(cita.fecha);
  const [disponibilidad, setDisponibilidad] = useState<DisponibilidadDia | null>(
    null,
  );
  const [cargandoSlots, setCargandoSlots] = useState(false);
  const [errorSlots, setErrorSlots] = useState<string | null>(null);

  useEffect(() => {
    setDuracion(cita.duracionMin);
    setError(null);
    setConflicto(null);
    setConfirmarCancelacion(false);
    setReprogramando(false);
    setDiaReprogramacion(cita.fecha);
    setDisponibilidad(null);
  }, [cita.id, cita.duracionMin, cita.fecha]);

  useEffect(() => {
    if (!reprogramando) return;
    let activo = true;
    setCargandoSlots(true);
    setErrorSlots(null);

    obtenerDisponibilidad({
      dia: diaReprogramacion,
      tratamientoId: cita.tratamiento.id,
      excluirCitaId: cita.id,
    })
      .then((datos) => {
        if (activo) setDisponibilidad(datos);
      })
      .catch((fallo) => {
        if (activo) setErrorSlots(mensajeDeError(fallo));
      })
      .finally(() => {
        if (activo) setCargandoSlots(false);
      });

    return () => {
      activo = false;
    };
  }, [reprogramando, diaReprogramacion, cita.id, cita.tratamiento.id]);

  const puedeGestion = rol === 'recepcion' || rol === 'admin';
  const puedeConfirmar =
    puedeGestion && (cita.estado === 'por_confirmar' || cita.estado === 'confirmada');
  const puedeReprogramar =
    (cita.estado === 'por_confirmar' || cita.estado === 'confirmada') &&
    puedeGestionarTiempo;
  const puedeCancelar =
    cita.estado !== 'cancelada' &&
    cita.estado !== 'completada' &&
    puedeGestionarTiempo;
  const puedeDeshacer = puedeGestion && cita.estado === 'cancelada';

  const gruposSlots = useMemo(() => {
    if (!disponibilidad) return [];
    return Object.entries(
      disponibilidad.slots.reduce<Record<string, typeof disponibilidad.slots>>(
        (grupos, slot) => {
          const clave = slot.profesional.nombre;
          grupos[clave] = [...(grupos[clave] ?? []), slot];
          return grupos;
        },
        {},
      ),
    );
  }, [disponibilidad]);

  async function aplicarDuracion(nuevaDuracion: number) {
    if (guardando) return;
    setDuracion(nuevaDuracion);
    setGuardando(true);
    setError(null);
    setConflicto(null);
    try {
      const actualizada = await confirmarCita(cita.id, nuevaDuracion);
      onActualizada(actualizada);
    } catch (fallo) {
      if (fallo instanceof ApiError && fallo.codigo === 'AJUSTE_EN_CONFLICTO') {
        setConflicto(fallo.detalles as DetalleConflicto);
      } else {
        setError(mensajeDeError(fallo));
      }
    } finally {
      setGuardando(false);
    }
  }

  async function alCancelar() {
    if (guardando) return;
    setGuardando(true);
    setError(null);
    try {
      const actualizada = await cancelarCita(cita.id);
      onActualizada(actualizada);
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    } finally {
      setGuardando(false);
      setConfirmarCancelacion(false);
    }
  }

  async function alDeshacer() {
    if (guardando) return;
    setGuardando(true);
    setError(null);
    try {
      const actualizada = await deshacerCancelacion(cita.id);
      onActualizada(actualizada);
    } catch (fallo) {
      if (fallo instanceof ApiError && fallo.codigo === 'AJUSTE_EN_CONFLICTO') {
        setConflicto(fallo.detalles as DetalleConflicto);
      } else {
        setError(mensajeDeError(fallo));
      }
    } finally {
      setGuardando(false);
    }
  }

  async function alAtender() {
    if (guardando) return;
    setGuardando(true);
    setError(null);
    try {
      onActualizada(await iniciarAtencion(cita.id));
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    } finally {
      setGuardando(false);
    }
  }

  async function alCompletar() {
    if (guardando) return;
    setGuardando(true);
    setError(null);
    try {
      onActualizada(await finalizarAtencion(cita.id));
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    } finally {
      setGuardando(false);
    }
  }

  async function alReprogramar(horarioId: string) {
    if (guardando) return;
    setGuardando(true);
    setError(null);
    try {
      const actualizada = await reprogramarCita(cita.id, horarioId);
      setReprogramando(false);
      onActualizada(actualizada);
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Drawer
      titulo={cita.paciente.nombreCompleto ?? cita.paciente.nombre}
      subtitulo={`${cita.codigo} · ${formatearFechaLarga(cita.fecha)}`}
      onCerrar={onCerrar}
      footer={
        <Button variante="secundario" onClick={onCerrar} className="w-full">
          Cerrar ficha
        </Button>
      }
    >
      <div className="space-y-5">
        <div className="flex items-start justify-between gap-3">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.08em] ${CLASES_ESTADO[cita.estado]}`}
          >
            {ETIQUETAS_ESTADO[cita.estado]}
          </span>
          <span className="text-[11px] tabular-nums text-subtle">{cita.codigo}</span>
        </div>

        {error && <Alert>{error}</Alert>}

        <div className="rounded-xl border border-border bg-surface-2/40 p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[12px] font-semibold text-primary">
              {iniciales(cita.paciente.nombreCompleto ?? cita.paciente.nombre)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-semibold text-foreground">
                {cita.paciente.nombreCompleto ?? cita.paciente.nombre}
              </p>
            </div>
          </div>
          <div className="mt-3 border-t border-border pt-3">
            <ContactoPaciente
              celular={cita.paciente.celular}
              nombre={cita.paciente.nombreCompleto ?? cita.paciente.nombre}
            />
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-3 text-[12px]">
          <div className="rounded-lg border border-border px-3 py-2.5">
            <dt className="text-[10px] uppercase tracking-[0.12em] text-subtle">
              Tratamiento
            </dt>
            <dd className="mt-1 font-medium text-foreground">{cita.tratamiento.nombre}</dd>
          </div>
          <div className="rounded-lg border border-border px-3 py-2.5">
            <dt className="text-[10px] uppercase tracking-[0.12em] text-subtle">
              Profesional
            </dt>
            <dd className="mt-1 font-medium text-foreground">{cita.profesional.nombre}</dd>
          </div>
          <div className="rounded-lg border border-border px-3 py-2.5">
            <dt className="text-[10px] uppercase tracking-[0.12em] text-subtle">
              Duración estimada
            </dt>
            <dd className="mt-1 font-medium tabular-nums text-foreground">
              {cita.duracionMin} min
            </dd>
          </div>
          <div className="rounded-lg border border-border px-3 py-2.5">
            <dt className="text-[10px] uppercase tracking-[0.12em] text-subtle">
              Margen total
            </dt>
            <dd className="mt-1 font-medium tabular-nums text-foreground">
              {cita.margenTotalMin} min
            </dd>
          </div>
        </dl>

        <div className="rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.14em] text-subtle">
            <IconoReloj className="size-3.5" />
            Llegada, atención y salida
          </div>
          <div className="mt-3 grid grid-cols-4 gap-1 text-center">
            {[
              ['Llegada', cita.llegada],
              ['Inicio', cita.inicioEstimado],
              ['Fin', cita.finAtencion],
              ['Salida', cita.salida],
            ].map(([etiqueta, hora], indice) => (
              <div
                key={etiqueta}
                className={`rounded-lg px-1.5 py-2 ${
                  indice === 0
                    ? 'bg-primary/10 text-primary'
                    : 'bg-surface-2 text-foreground'
                }`}
              >
                <p className="text-[9px] uppercase tracking-[0.1em] opacity-70">
                  {etiqueta}
                </p>
                <p className="mt-0.5 text-[12.5px] font-semibold tabular-nums">{hora}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[10.5px] leading-relaxed text-subtle">
            Al paciente se le muestra la hora de llegada. La atención empieza 15 minutos después
            y el bloque se libera 15 minutos después del fin.
          </p>
        </div>

        {conflicto && (
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-[12px] leading-relaxed text-amber-800 dark:text-amber-200">
            <p className="font-semibold">El ajuste se cruza con otra cita.</p>
            {conflicto.conflicto && (
              <p className="mt-1">
                {conflicto.conflicto.paciente} · {conflicto.conflicto.tratamiento} a las{' '}
                {new Date(conflicto.conflicto.llegada).toLocaleTimeString('es-BO', {
                  hour: '2-digit',
                  minute: '2-digit',
                  timeZone: 'America/La_Paz',
                })}
                .
              </p>
            )}
            <p className="mt-1">
              Puedes acortar la duración a {conflicto.duracionMaxima} min o reprogramar esta
              cita.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variante="secundario"
                className="h-8 px-3 text-[11.5px]"
                onClick={() => void aplicarDuracion(conflicto.duracionMaxima)}
                cargando={guardando}
              >
                <IconoCheck className="size-3.5" />
                Acortar a {conflicto.duracionMaxima} min
              </Button>
              <Button
                variante="fantasma"
                className="h-8 px-3 text-[11.5px]"
                onClick={() => {
                  setConflicto(null);
                  setReprogramando(true);
                }}
              >
                Reprogramar
              </Button>
            </div>
          </div>
        )}

        {puedeConfirmar && !reprogramando && (
          <div className="rounded-xl border border-border p-4">
            <p className="text-[12px] font-semibold text-foreground">
              {cita.estado === 'confirmada' ? 'Ajustar duración' : 'Confirmar cita'}
            </p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-subtle">
              La duración incluye solo la atención. El sistema suma 30 minutos de margen y evita
              solapes con otras citas.
            </p>
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <label className="flex-1">
                <span className="mb-1.5 block text-[11px] font-medium text-muted">
                  Duración estimada
                </span>
                <select
                  value={duracion}
                  onChange={(evento) => setDuracion(Number(evento.target.value))}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-2.5 text-[13px] text-foreground outline-none focus:border-primary/70 focus:ring-4 focus:ring-primary/10"
                >
                  {DURACIONES.map((valor) => (
                    <option key={valor} value={valor}>
                      {valor} min
                    </option>
                  ))}
                </select>
              </label>
              <Button
                className="h-10 px-3 text-[12px]"
                onClick={() => void aplicarDuracion(duracion)}
                cargando={guardando}
              >
                <IconoCheck className="size-3.5" />
                {cita.estado === 'confirmada' ? 'Guardar' : 'Confirmar'}
              </Button>
            </div>
          </div>
        )}

        {reprogramando ? (
          <div className="rounded-xl border border-primary/25 bg-primary/[0.04] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] font-semibold text-foreground">Reprogramar cita</p>
              <button
                type="button"
                onClick={() => setReprogramando(false)}
                className="flex size-7 items-center justify-center rounded-md text-subtle hover:bg-surface-2 hover:text-foreground"
                aria-label="Cerrar reprogramación"
              >
                <IconoCerrar className="size-3.5" />
              </button>
            </div>
            <label className="mt-3 block">
              <span className="mb-1.5 block text-[11px] font-medium text-muted">Fecha</span>
              <input
                type="date"
                value={diaReprogramacion}
                onChange={(evento) => setDiaReprogramacion(evento.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-surface px-2.5 text-[13px] text-foreground outline-none focus:border-primary/70 focus:ring-4 focus:ring-primary/10"
              />
            </label>

            <div className="mt-3">
              {cargandoSlots ? (
                <div className="flex items-center gap-2 py-4 text-[11.5px] text-muted">
                  <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Buscando cupos…
                </div>
              ) : errorSlots ? (
                <Alert>{errorSlots}</Alert>
              ) : gruposSlots.length === 0 ? (
                <p className="py-3 text-[11.5px] leading-relaxed text-muted">
                  No hay cupos libres para ese día. Prueba otra fecha.
                </p>
              ) : (
                <div className="space-y-3">
                  {gruposSlots.map(([nombre, slots]) => (
                    <div key={nombre}>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-subtle">
                        {nombre}
                      </p>
                      <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                        {slots.map((slot) => (
                          <button
                            key={slot.horarioId}
                            type="button"
                            disabled={guardando}
                            onClick={() => void alReprogramar(slot.horarioId)}
                            className="rounded-lg border border-border bg-surface px-2 py-2 text-left transition-colors hover:border-primary/40 hover:bg-primary/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                          >
                            <span className="block text-[12px] font-semibold tabular-nums text-foreground">
                              {slot.hora}
                            </span>
                            <span className="mt-0.5 block text-[9px] text-subtle">
                              fin {slot.finAtencion}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {puedeReprogramar && (
              <Button
                variante="secundario"
                className="w-full"
                onClick={() => setReprogramando(true)}
              >
                <IconoCalendario className="size-4" />
                Reprogramar a otro horario
              </Button>
            )}

            {cita.estado === 'confirmada' && (
              <Button variante="secundario" className="w-full" onClick={() => void alAtender()} cargando={guardando}>
                <IconoUsuario className="size-4" />
                Iniciar atención
              </Button>
            )}

            {cita.estado === 'atendiendo' && (
              <Button className="w-full" onClick={() => void alCompletar()} cargando={guardando}>
                <IconoCheck className="size-4" />
                Completar atención
              </Button>
            )}

            {!puedeGestionarTiempo && cita.estado !== 'cancelada' && cita.estado !== 'completada' && (
              <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2.5 text-[11.5px] leading-relaxed text-amber-800 dark:text-amber-200">
                Reprogramar o cancelar solo está disponible hasta 12 horas antes de la cita.
              </p>
            )}

            {puedeDeshacer && (
              <Button variante="secundario" className="w-full" onClick={() => void alDeshacer()} cargando={guardando}>
                Deshacer cancelación
              </Button>
            )}

            {puedeCancelar && (
              <div className="rounded-xl border border-danger-border bg-danger-bg/60 p-3">
                {confirmarCancelacion ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11.5px] font-medium text-danger">
                      ¿Cancelar esta cita? El cupo se libera.
                    </p>
                    <div className="flex gap-1.5">
                      <Button
                        variante="fantasma"
                        className="h-8 px-2.5 text-[11.5px]"
                        onClick={() => setConfirmarCancelacion(false)}
                      >
                        No
                      </Button>
                      <Button
                        variante="peligro"
                        className="h-8 px-2.5 text-[11.5px]"
                        onClick={() => void alCancelar()}
                        cargando={guardando}
                      >
                        Sí, cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmarCancelacion(true)}
                    className="w-full text-left text-[11.5px] font-medium text-danger hover:underline"
                  >
                    Cancelar cita
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </Drawer>
  );
}
