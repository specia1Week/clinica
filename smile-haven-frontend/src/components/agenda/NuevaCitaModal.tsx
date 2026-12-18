import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ApiError,
  buscarPacientes,
  crearCita,
  crearPaciente,
  listarTratamientos,
  obtenerDisponibilidad,
} from '../../lib/api';
import {
  formatearFechaLarga,
  iniciales,
  type CitaDetalle,
  type DisponibilidadDia,
  type PacienteResumen,
  type Profesional,
  type SlotDisponible,
  type Tratamiento,
} from '../../lib/agenda';
import { mensajeDeError } from '../../lib/errors';
import {
  IconoBuscar,
  IconoCalendario,
  IconoCheck,
  IconoMas,
  IconoReloj,
  IconoUsuario,
} from '../icons';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { Modal } from '../ui/Modal';

interface Props {
  dia: string;
  profesionales: Profesional[];
  onCerrar: () => void;
  onCreada: (cita: CitaDetalle) => void;
}

function Paso({ numero, titulo }: { numero: string; titulo: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex size-6 items-center justify-center rounded-full border border-border bg-surface-2 text-[10px] font-semibold text-muted">
        {numero}
      </span>
      <h3 className="text-[12px] font-semibold uppercase tracking-[0.12em] text-muted">
        {titulo}
      </h3>
    </div>
  );
}

export function NuevaCitaModal({ dia, profesionales, onCerrar, onCreada }: Props) {
  const [tratamientos, setTratamientos] = useState<Tratamiento[]>([]);
  const [cargandoTratamientos, setCargandoTratamientos] = useState(true);
  const [errorTratamientos, setErrorTratamientos] = useState<string | null>(null);

  const [busqueda, setBusqueda] = useState('');
  const [resultados, setResultados] = useState<PacienteResumen[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState<string | null>(null);
  const [paciente, setPaciente] = useState<PacienteResumen | null>(null);

  const [mostrarNuevo, setMostrarNuevo] = useState(false);
  const [nombreNuevo, setNombreNuevo] = useState('');
  const [apellidoNuevo, setApellidoNuevo] = useState('');
  const [celularNuevo, setCelularNuevo] = useState('');
  const [errorNuevo, setErrorNuevo] = useState<string | null>(null);
  const [creandoPaciente, setCreandoPaciente] = useState(false);

  const [tratamientoId, setTratamientoId] = useState('');
  const [profesionalId, setProfesionalId] = useState('');
  const [fecha, setFecha] = useState(dia);
  const [disponibilidad, setDisponibilidad] = useState<DisponibilidadDia | null>(
    null,
  );
  const [cargandoSlots, setCargandoSlots] = useState(false);
  const [errorSlots, setErrorSlots] = useState<string | null>(null);
  const [slot, setSlot] = useState<SlotDisponible | null>(null);

  const [enviando, setEnviando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    listarTratamientos()
      .then((datos) => {
        if (activo) setTratamientos(datos);
      })
      .catch((fallo) => {
        if (activo) setErrorTratamientos(mensajeDeError(fallo));
      })
      .finally(() => {
        if (activo) setCargandoTratamientos(false);
      });
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    let activo = true;
    const temporizador = window.setTimeout(() => {
      setBuscando(true);
      setErrorBusqueda(null);
      buscarPacientes(busqueda)
        .then((datos) => {
          if (activo) setResultados(datos);
        })
        .catch((fallo) => {
          if (activo) setErrorBusqueda(mensajeDeError(fallo));
        })
        .finally(() => {
          if (activo) setBuscando(false);
        });
    }, 280);

    return () => {
      activo = false;
      window.clearTimeout(temporizador);
    };
  }, [busqueda]);

  const cargarSlots = useCallback(async () => {
    if (!tratamientoId) {
      setDisponibilidad(null);
      return;
    }
    setCargandoSlots(true);
    setErrorSlots(null);
    try {
      const datos = await obtenerDisponibilidad({
        dia: fecha,
        tratamientoId,
        profesionalId: profesionalId || undefined,
      });
      setDisponibilidad(datos);
    } catch (fallo) {
      setErrorSlots(mensajeDeError(fallo));
    } finally {
      setCargandoSlots(false);
    }
  }, [fecha, tratamientoId, profesionalId]);

  useEffect(() => {
    void cargarSlots();
  }, [cargarSlots]);

  const gruposSlots = useMemo(() => {
    if (!disponibilidad) return [];
    return Object.entries(
      disponibilidad.slots.reduce<Record<string, SlotDisponible[]>>((grupos, item) => {
        const clave = item.profesional.nombre;
        grupos[clave] = [...(grupos[clave] ?? []), item];
        return grupos;
      }, {}),
    );
  }, [disponibilidad]);

  async function alCrearPaciente() {
    setErrorNuevo(null);
    const nombre = nombreNuevo.trim().replace(/\s+/g, ' ');
    const apellido = apellidoNuevo.trim().replace(/\s+/g, ' ');
    if (nombre.length < 2) { setErrorNuevo('Escribe el nombre.'); return; }
    if (apellido.length < 2) { setErrorNuevo('Escribe el apellido.'); return; }
    if (!/^[67]\d{7}$/.test(celularNuevo)) {
      setErrorNuevo('Escribe un celular válido de 8 dígitos que empiece con 6 o 7.');
      return;
    }
    setCreandoPaciente(true);
    try {
      const creado = await crearPaciente({ nombre, apellido, celular: `+591${celularNuevo}` });
      setPaciente(creado);
      setResultados((previos) => [creado, ...previos]);
      setMostrarNuevo(false);
      setNombreNuevo('');
      setApellidoNuevo('');
      setCelularNuevo('');
      setBusqueda(creado.nombreCompleto ?? creado.nombre);
    } catch (fallo) {
      setErrorNuevo(mensajeDeError(fallo));
    } finally {
      setCreandoPaciente(false);
    }
  }

  async function alReservar() {
    if (!paciente || !tratamientoId || !slot || enviando) return;

    setEnviando(true);
    setErrorGeneral(null);
    try {
      const cita = await crearCita(
        {
          pacienteId: paciente.id,
          tratamientoId,
          horarioId: slot.horarioId,
        },
        crypto.randomUUID(),
      );
      onCreada(cita);
    } catch (fallo) {
      if (fallo instanceof ApiError && fallo.codigo === 'HORARIO_NO_DISPONIBLE') {
        setErrorGeneral('Ese cupo acaba de ocuparse. Elige otro horario.');
        setSlot(null);
        void cargarSlots();
      } else {
        setErrorGeneral(mensajeDeError(fallo));
      }
    } finally {
      setEnviando(false);
    }
  }

  const listo = Boolean(paciente && tratamientoId && slot);

  return (
    <Modal
      titulo="Nueva cita"
      descripcion="Selecciona el paciente, el tratamiento y un horario disponible."
      onCerrar={onCerrar}
      ancho="max-w-4xl"
      footer={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 text-[11px] leading-relaxed text-subtle">
            {listo && slot ? (
              <span className="block truncate">
                {(paciente?.nombreCompleto ?? paciente?.nombre) ?? ''} · {formatearFechaLarga(fecha)} · {slot.hora} con{' '}
                {slot.profesional.nombre}
              </span>
            ) : (
              'Completa paciente, tratamiento y cupo para reservar.'
            )}
          </div>
          <div className="flex shrink-0 gap-2">
            <Button variante="secundario" onClick={onCerrar} disabled={enviando}>
              Cancelar
            </Button>
            <Button onClick={() => void alReservar()} cargando={enviando} disabled={!listo}>
              <IconoCheck className="size-4" />
              Reservar cita
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        {errorGeneral && <Alert>{errorGeneral}</Alert>}

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
          <div className="space-y-5">
            <section>
              <Paso numero="1" titulo="Paciente" />

              {paciente ? (
                <div className="mt-3 flex items-center gap-3 rounded-xl border border-primary/25 bg-primary/[0.05] p-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                    {iniciales(paciente.nombre)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-foreground">
                      {paciente.nombreCompleto ?? paciente.nombre}
                    </p>
                    {!(paciente.apellido ?? '').trim() && (
                      <p className="text-[10px] text-amber-700 dark:text-amber-300">Falta completar el apellido.</p>
                    )}
                    <p className="text-[11px] text-muted">{paciente.celular}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPaciente(null)}
                    className="text-[11px] font-medium text-primary hover:underline"
                  >
                    Cambiar
                  </button>
                </div>
              ) : (
                <>
                  <div className="mt-3">
                    <Field
                      id="buscar-paciente"
                      etiqueta="Buscar por nombre o celular"
                      placeholder="Ej. María o 71234567"
                      icono={<IconoBuscar className="size-4" />}
                      value={busqueda}
                      onChange={(evento) => setBusqueda(evento.target.value)}
                      autoFocus
                    />
                  </div>

                  {errorBusqueda && (
                    <p className="mt-2 text-[11px] text-danger">{errorBusqueda}</p>
                  )}

                  <div className="mt-2 max-h-[188px] overflow-y-auto rounded-xl border border-border">
                    {buscando && resultados.length === 0 ? (
                      <div className="flex items-center gap-2 px-3 py-4 text-[11.5px] text-muted">
                        <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        Buscando pacientes…
                      </div>
                    ) : resultados.length === 0 ? (
                      <p className="px-3 py-4 text-[11.5px] leading-relaxed text-muted">
                        {busqueda.trim()
                          ? 'No encontramos pacientes con ese dato.'
                          : 'Aún no hay pacientes registrados.'}
                      </p>
                    ) : (
                      resultados.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setPaciente(item)}
                          className="flex w-full items-center gap-3 border-b border-border px-3 py-2.5 text-left last:border-b-0 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                        >
                          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[10px] font-semibold text-muted">
                            {iniciales(item.nombre)}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[12.5px] font-medium text-foreground">
                              {item.nombreCompleto ?? item.nombre}
                            </span>
                            {!(item.apellido ?? '').trim() && (
                              <span className="block text-[10px] text-amber-700 dark:text-amber-300">Falta completar el apellido</span>
                            )}
                            <span className="block text-[10.5px] text-subtle">
                              {item.celular}
                            </span>
                          </span>
                        </button>
                      ))
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setMostrarNuevo((visible) => !visible)}
                    className="mt-2 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-primary hover:underline"
                  >
                    <IconoMas className="size-3.5" />
                    {mostrarNuevo ? 'Ocultar registro rápido' : 'Registrar paciente nuevo'}
                  </button>

                  {mostrarNuevo && (
                    <div className="mt-3 space-y-3 rounded-xl border border-border bg-surface-2/40 p-3">
                      <div className="grid gap-3 sm:grid-cols-2">
                      <Field
                        id="nuevo-nombre"
                        etiqueta="Nombre(s)"
                        placeholder="María Fernanda"
                        value={nombreNuevo}
                        onChange={(evento) => setNombreNuevo(evento.target.value)}
                      />
                      <Field
                        id="nuevo-apellido"
                        etiqueta="Apellido(s)"
                        placeholder="López Rivera"
                        icono={<IconoUsuario className="size-4" />}
                        value={apellidoNuevo}
                        onChange={(evento) => setApellidoNuevo(evento.target.value)}
                      />
                      </div>
                      <Field
                        id="nuevo-celular"
                        etiqueta="Celular"
                        type="tel"
                        inputMode="numeric"
                        placeholder="71234567"
                        prefijo="+591"
                        maxLength={8}
                        value={celularNuevo}
                        onChange={(evento) =>
                          setCelularNuevo(
                            evento.target.value.replace(/\D/g, '').slice(0, 8),
                          )
                        }
                      />
                      {errorNuevo && <Alert>{errorNuevo}</Alert>}
                      <Button
                        variante="secundario"
                        className="h-9 w-full text-[12px]"
                        onClick={() => void alCrearPaciente()}
                        cargando={creandoPaciente}
                      >
                        Guardar y seleccionar
                      </Button>
                    </div>
                  )}
                </>
              )}
            </section>

            <section>
              <Paso numero="2" titulo="Tratamiento y profesional" />
              <div className="mt-3 space-y-3">
                <label className="block">
                  <span className="mb-1.5 block text-[11.5px] font-medium text-muted">
                    Tratamiento
                  </span>
                  <select
                    value={tratamientoId}
                    onChange={(evento) => {
                      setTratamientoId(evento.target.value);
                      setSlot(null);
                      setProfesionalId('');
                    }}
                    disabled={cargandoTratamientos}
                    className="h-10 w-full rounded-lg border border-border bg-surface px-2.5 text-[13px] text-foreground outline-none focus:border-primary/70 focus:ring-4 focus:ring-primary/10 disabled:opacity-60"
                  >
                    <option value="">
                      {cargandoTratamientos ? 'Cargando tratamientos…' : 'Elige un tratamiento'}
                    </option>
                    {tratamientos.map((tratamiento) => (
                      <option key={tratamiento.id} value={tratamiento.id}>
                        {tratamiento.nombre} · {tratamiento.duracionMin} min
                      </option>
                    ))}
                  </select>
                </label>
                {errorTratamientos && <Alert>{errorTratamientos}</Alert>}

                <label className="block">
                  <span className="mb-1.5 block text-[11.5px] font-medium text-muted">
                    Profesional
                  </span>
                  <select
                    value={profesionalId}
                    onChange={(evento) => {
                      setProfesionalId(evento.target.value);
                      setSlot(null);
                    }}
                    disabled={!tratamientoId}
                    className="h-10 w-full rounded-lg border border-border bg-surface px-2.5 text-[13px] text-foreground outline-none focus:border-primary/70 focus:ring-4 focus:ring-primary/10 disabled:opacity-60"
                  >
                    <option value="">Cualquier profesional disponible</option>
                    {profesionales
                      .filter(
                        (profesional) =>
                          !tratamientoId ||
                          profesional.tratamientos.includes(tratamientoId),
                      )
                      .map((profesional) => (
                        <option key={profesional.id} value={profesional.id}>
                          {profesional.nombre} · {profesional.especialidad}
                        </option>
                      ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-[11.5px] font-medium text-muted">
                    Fecha
                  </span>
                  <input
                    type="date"
                    value={fecha}
                    onChange={(evento) => {
                      setFecha(evento.target.value);
                      setSlot(null);
                    }}
                    className="h-10 w-full rounded-lg border border-border bg-surface px-2.5 text-[13px] text-foreground outline-none focus:border-primary/70 focus:ring-4 focus:ring-primary/10"
                  />
                </label>
              </div>
            </section>
          </div>

          <section className="min-w-0">
            <Paso numero="3" titulo="Cupo disponible" />
            <div className="mt-3 rounded-xl border border-border bg-surface-2/30 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted">
                  <IconoCalendario className="size-3.5" />
                  {formatearFechaLarga(fecha)}
                </p>
                {disponibilidad && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-subtle">
                    <IconoReloj className="size-3" />
                    {disponibilidad.duracionMin} min + {disponibilidad.margenTotalMin}{' '}
                    margen
                  </span>
                )}
              </div>

              <div className="mt-3">
                {!tratamientoId ? (
                  <p className="py-8 text-center text-[11.5px] leading-relaxed text-muted">
                    Elige un tratamiento para ver los cupos libres del día.
                  </p>
                ) : cargandoSlots ? (
                  <div className="flex items-center justify-center gap-2 py-10 text-[11.5px] text-muted">
                    <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Buscando cupos…
                  </div>
                ) : errorSlots ? (
                  <Alert>{errorSlots}</Alert>
                ) : gruposSlots.length === 0 ? (
                  <p className="py-8 text-center text-[11.5px] leading-relaxed text-muted">
                    No hay cupos libres para ese tratamiento en la fecha elegida. Prueba otro
                    día o profesional.
                  </p>
                ) : (
                  <div className="max-h-[360px] space-y-4 overflow-y-auto pr-1">
                    {gruposSlots.map(([nombre, slots]) => (
                      <div key={nombre}>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-subtle">
                          {nombre}
                        </p>
                        <div className="mt-1.5 grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-3">
                          {slots.map((item) => {
                            const activo = slot?.horarioId === item.horarioId;
                            return (
                              <button
                                key={item.horarioId}
                                type="button"
                                onClick={() => setSlot(item)}
                                aria-pressed={activo}
                                className={`rounded-lg border px-2 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                                  activo
                                    ? 'border-primary/60 bg-primary/10'
                                    : 'border-border bg-surface hover:border-border-strong hover:bg-surface-2'
                                }`}
                              >
                                <span className="block text-[12px] font-semibold tabular-nums text-foreground">
                                  {item.hora}
                                </span>
                                <span className="mt-0.5 block text-[9px] text-subtle">
                                  fin {item.finAtencion}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {slot && (
              <div className="mt-3 rounded-xl border border-primary/25 bg-primary/[0.05] p-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary">
                  Cupo seleccionado
                </p>
                <p className="mt-1 text-[13px] font-semibold text-foreground">
                  {slot.hora} · {slot.profesional.nombre}
                </p>
                <p className="mt-0.5 text-[10.5px] text-muted">
                  Llegada {slot.hora} · inicio {slot.inicioEstimado} · salida{' '}
                  {slot.salida}
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </Modal>
  );
}
