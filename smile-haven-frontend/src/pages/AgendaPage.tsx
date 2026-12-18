import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ETIQUETAS_ROL } from '../auth/tipos';
import { AgendaList } from '../components/agenda/AgendaList';
import { AgendaTimeline } from '../components/agenda/AgendaTimeline';
import { CitaDrawer } from '../components/agenda/CitaDrawer';
import { NuevaCitaModal } from '../components/agenda/NuevaCitaModal';
import { Backdrop } from '../components/Backdrop';
import { Brand } from '../components/Brand';
import { ThemeToggle } from '../components/ThemeToggle';
import {
  IconoBorrar,
  IconoBuscar,
  IconoCalendario,
  IconoCheck,
  IconoChevronIzquierda,
  IconoChevronDerecha,
  IconoColumnas,
  IconoLista,
  IconoMas,
  IconoRefrescar,
  IconoSalir,
} from '../components/icons';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { obtenerAgenda } from '../lib/api';
import {
  CLASES_ESTADO,
  ESTADOS,
  ETIQUETAS_ESTADO,
  formatearFechaLarga,
  hoyBolivia,
  sumarDiasIso,
  type AgendaDia,
  type CitaDetalle,
  type EstadoCita,
} from '../lib/agenda';
import { mensajeDeError } from '../lib/errors';

type Vista = 'timeline' | 'lista';
type FiltroEstado = 'todos' | EstadoCita;

function vistaInicial(): Vista {
  if (typeof window === 'undefined') return 'timeline';
  return window.matchMedia('(min-width: 1024px)').matches ? 'timeline' : 'lista';
}

function Resumen({
  etiqueta,
  valor,
  clase,
}: {
  etiqueta: string;
  valor: number;
  clase?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface px-3 py-2.5">
      <p className={`text-[18px] font-semibold tabular-nums ${clase ?? 'text-foreground'}`}>
        {valor}
      </p>
      <p className="mt-0.5 text-[9.5px] uppercase tracking-[0.12em] text-subtle">
        {etiqueta}
      </p>
    </div>
  );
}

export function AgendaPage() {
  const { usuario, cerrarSesion } = useAuth();
  const [dia, setDia] = useState(hoyBolivia);
  const [agenda, setAgenda] = useState<AgendaDia | null>(null);
  const [cargando, setCargando] = useState(true);
  const [actualizando, setActualizando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [vista, setVista] = useState<Vista>(vistaInicial);
  const [profesionalFiltro, setProfesionalFiltro] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState<FiltroEstado>('todos');
  const [busqueda, setBusqueda] = useState('');
  const [citaSeleccionada, setCitaSeleccionada] = useState<CitaDetalle | null>(
    null,
  );
  const [modalNueva, setModalNueva] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [saliendo, setSaliendo] = useState(false);
  const peticionRef = useRef(0);
  const avisoRef = useRef<number | null>(null);

  const cargar = useCallback(
    async (modo: 'inicial' | 'refresco' = 'refresco') => {
      const peticion = ++peticionRef.current;
      if (modo === 'inicial') setCargando(true);
      else setActualizando(true);
      setError(null);

      try {
        const datos = await obtenerAgenda(dia);
        if (peticion !== peticionRef.current) return;
        setAgenda(datos);
        setCitaSeleccionada((previa) =>
          previa ? datos.citas.find((cita) => cita.id === previa.id) ?? null : null,
        );
      } catch (fallo) {
        if (peticion !== peticionRef.current) return;
        setError(mensajeDeError(fallo));
      } finally {
        if (peticion === peticionRef.current) {
          setCargando(false);
          setActualizando(false);
        }
      }
    },
    [dia],
  );

  useEffect(() => {
    setAgenda(null);
    setCitaSeleccionada(null);
    void cargar('inicial');
  }, [cargar]);

  useEffect(() => {
    if (!aviso) return;
    if (avisoRef.current) window.clearTimeout(avisoRef.current);
    avisoRef.current = window.setTimeout(() => setAviso(null), 4500);
    return () => {
      if (avisoRef.current) window.clearTimeout(avisoRef.current);
    };
  }, [aviso]);

  function cambiarDia(nuevoDia: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nuevoDia)) return;
    setDia(nuevoDia);
    setCitaSeleccionada(null);
  }

  function alActualizarCita(actualizada: CitaDetalle) {
    setCitaSeleccionada(actualizada);
    setAgenda((previa) =>
      previa
        ? {
            ...previa,
            citas: previa.citas.map((cita) =>
              cita.id === actualizada.id ? actualizada : cita,
            ),
          }
        : previa,
    );
    setAviso('Cita actualizada.');
    void cargar('refresco');
  }

  function alCrearCita(cita: CitaDetalle) {
    setModalNueva(false);
    setCitaSeleccionada(cita);
    setAviso(`Cita ${cita.codigo} creada para ${cita.paciente.nombre}.`);
    if (cita.fecha !== dia) {
      setDia(cita.fecha);
    } else {
      void cargar('refresco');
    }
  }

  async function alSalir() {
    setSaliendo(true);
    try {
      await cerrarSesion();
    } finally {
      setSaliendo(false);
    }
  }

  const citasFiltradas = useMemo(() => {
    if (!agenda) return [];
    const texto = busqueda.trim().toLowerCase();
    return agenda.citas.filter((cita) => {
      if (profesionalFiltro && cita.profesional.id !== profesionalFiltro) {
        return false;
      }
      if (estadoFiltro !== 'todos' && cita.estado !== estadoFiltro) return false;
      if (!texto) return true;
      const contenido =
        `${cita.paciente.nombre} ${cita.paciente.celular} ${cita.codigo} ${cita.tratamiento.nombre} ${cita.profesional.nombre}`.toLowerCase();
      return contenido.includes(texto);
    });
  }, [agenda, busqueda, estadoFiltro, profesionalFiltro]);

  const profesionalesTimeline = useMemo(() => {
    if (!agenda) return [];
    return profesionalFiltro
      ? agenda.profesionales.filter(
          (profesional) => profesional.id === profesionalFiltro,
        )
      : agenda.profesionales;
  }, [agenda, profesionalFiltro]);

  const filtrosActivos =
    Boolean(busqueda.trim()) || Boolean(profesionalFiltro) || estadoFiltro !== 'todos';

  function limpiarFiltros() {
    setBusqueda('');
    setProfesionalFiltro('');
    setEstadoFiltro('todos');
  }

  const resumen = agenda?.resumen;
  const puedeCrear = usuario?.rol === 'recepcion' || usuario?.rol === 'admin';

  return (
    <div className="relative min-h-dvh">
      <Backdrop />

      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1500px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-4">
            <Brand />
            <span className="hidden h-6 w-px bg-border sm:block" />
            <nav className="hidden items-center gap-1 sm:flex">
              <Link
                to="/panel"
                className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
              >
                Panel
              </Link>
              <span className="rounded-lg bg-surface-2 px-2.5 py-1.5 text-[12.5px] font-medium text-foreground">
                Agenda
              </span>
              {usuario?.rol !== 'admin' && (
                <Link
                  to="/pacientes"
                  className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
                >
                  Pacientes
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="mr-1 hidden items-center gap-2 rounded-full border border-border bg-surface px-2.5 py-1 md:flex">
              <span className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-[8px] font-semibold text-primary">
                {usuario?.rol === 'recepcion' ? 'R' : usuario?.rol === 'admin' ? 'A' : 'P'}
              </span>
              <span className="max-w-[150px] truncate text-[10.5px] text-muted">
                {usuario?.correo}
              </span>
            </div>
            <ThemeToggle />
            <Button
              variante="fantasma"
              className="h-9 px-2.5 text-[12.5px]"
              onClick={() => void alSalir()}
              cargando={saliendo}
              aria-label="Cerrar sesión"
            >
              <IconoSalir className="size-4" />
              <span className="hidden sm:inline">Salir</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1500px] px-4 pb-12 pt-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-2.5 py-1 text-[9.5px] font-medium uppercase tracking-[0.16em] text-muted">
              <span className="size-1.5 rounded-full bg-primary" />
              {usuario ? ETIQUETAS_ROL[usuario.rol] : 'Agenda'}
            </div>
            <h1 className="mt-3 text-[1.8rem] font-semibold tracking-[-0.035em] text-foreground sm:text-[2.1rem]">
              Agenda del día
            </h1>
            <p className="mt-1.5 text-[12.5px] text-muted">{formatearFechaLarga(dia)}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variante="secundario"
              onClick={() => void cargar('refresco')}
              cargando={actualizando}
              className="h-10 px-3 text-[12.5px]"
              aria-label="Actualizar agenda"
            >
              <IconoRefrescar className="size-4" />
              <span className="hidden sm:inline">Actualizar</span>
            </Button>
            {puedeCrear && (
              <Button
                onClick={() => setModalNueva(true)}
                className="h-10 px-3.5 text-[12.5px]"
              >
                <IconoMas className="size-4" />
                Nueva cita
              </Button>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface p-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => cambiarDia(sumarDiasIso(dia, -1))}
              aria-label="Día anterior"
              className="flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <IconoChevronIzquierda className="size-4" />
            </button>
            <input
              type="date"
              value={dia}
              onChange={(evento) => cambiarDia(evento.target.value)}
              aria-label="Elegir fecha"
              className="h-9 rounded-lg border border-border bg-surface px-2.5 text-[12.5px] text-foreground outline-none focus:border-primary/70 focus:ring-4 focus:ring-primary/10"
            />
            <button
              type="button"
              onClick={() => cambiarDia(sumarDiasIso(dia, 1))}
              aria-label="Día siguiente"
              className="flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <IconoChevronDerecha className="size-4" />
            </button>
          </div>

          <Button
            variante="secundario"
            className="h-9 px-3 text-[12px]"
            onClick={() => cambiarDia(hoyBolivia())}
          >
            Hoy
          </Button>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium ${
              agenda?.dia
                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-border bg-surface-2 text-subtle'
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${agenda?.dia ? 'bg-emerald-500' : 'bg-subtle'}`}
            />
            {agenda?.dia ? 'Día habilitado' : 'Sin agenda generada'}
          </span>

          {actualizando && (
            <span className="inline-flex items-center gap-1.5 text-[10.5px] text-subtle">
              <span className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Actualizando…
            </span>
          )}

          <div className="ml-auto hidden text-[10.5px] text-subtle sm:block">
            45 min de atención + 15 llegada + 15 salida
          </div>
        </div>

        {aviso && (
          <div className="mt-4 flex items-start justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-[12px] text-emerald-800 dark:text-emerald-200">
            <span className="flex items-start gap-2">
              <IconoCheck className="mt-0.5 size-4 shrink-0" />
              {aviso}
            </span>
            <button
              type="button"
              onClick={() => setAviso(null)}
              className="text-[11px] font-medium underline-offset-2 hover:underline"
            >
              Cerrar
            </button>
          </div>
        )}

        {error && (
          <div className="mt-4">
            <Alert>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => void cargar('inicial')}
                  className="font-semibold underline underline-offset-2"
                >
                  Reintentar
                </button>
              </div>
            </Alert>
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <Resumen etiqueta="Total" valor={resumen?.total ?? 0} />
          <Resumen
            etiqueta="Por confirmar"
            valor={resumen?.porConfirmar ?? 0}
            clase="text-amber-600 dark:text-amber-300"
          />
          <Resumen
            etiqueta="Confirmadas"
            valor={resumen?.confirmadas ?? 0}
            clase="text-emerald-600 dark:text-emerald-300"
          />
          <Resumen
            etiqueta="En atención"
            valor={resumen?.atendiendo ?? 0}
            clase="text-sky-600 dark:text-sky-300"
          />
          <Resumen etiqueta="Completadas" valor={resumen?.completadas ?? 0} />
          <Resumen
            etiqueta="Canceladas"
            valor={resumen?.canceladas ?? 0}
            clase="text-rose-600 dark:text-rose-300"
          />
        </div>

        <div className="mt-5 flex flex-col gap-2 rounded-2xl border border-border bg-surface p-2.5 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <IconoBuscar className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <input
              type="search"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              placeholder="Buscar paciente, código o tratamiento…"
              aria-label="Buscar en la agenda"
              className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-[12.5px] text-foreground outline-none placeholder:text-subtle/70 focus:border-primary/70 focus:ring-4 focus:ring-primary/10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={profesionalFiltro}
              onChange={(evento) => setProfesionalFiltro(evento.target.value)}
              aria-label="Filtrar por profesional"
              className="h-9 max-w-[220px] rounded-lg border border-border bg-surface px-2.5 text-[12px] text-foreground outline-none focus:border-primary/70 focus:ring-4 focus:ring-primary/10"
            >
              <option value="">Todos los profesionales</option>
              {agenda?.profesionales.map((profesional) => (
                <option key={profesional.id} value={profesional.id}>
                  {profesional.nombre}
                </option>
              ))}
            </select>

            <select
              value={estadoFiltro}
              onChange={(evento) =>
                setEstadoFiltro(evento.target.value as FiltroEstado)
              }
              aria-label="Filtrar por estado"
              className="h-9 rounded-lg border border-border bg-surface px-2.5 text-[12px] text-foreground outline-none focus:border-primary/70 focus:ring-4 focus:ring-primary/10"
            >
              <option value="todos">Todos los estados</option>
              {ESTADOS.map((estado) => (
                <option key={estado} value={estado}>
                  {ETIQUETAS_ESTADO[estado]}
                </option>
              ))}
            </select>

            {filtrosActivos && (
              <button
                type="button"
                onClick={limpiarFiltros}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[11.5px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
              >
                <IconoBorrar className="size-3.5" />
                Limpiar
              </button>
            )}

            <div className="ml-auto flex items-center gap-0.5 rounded-lg border border-border bg-surface-2 p-0.5">
              <button
                type="button"
                onClick={() => setVista('timeline')}
                aria-pressed={vista === 'timeline'}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-medium transition-colors ${
                  vista === 'timeline'
                    ? 'bg-surface text-foreground shadow-sm'
                    : 'text-muted hover:text-foreground'
                }`}
              >
                <IconoColumnas className="size-3.5" />
                <span className="hidden sm:inline">Timeline</span>
              </button>
              <button
                type="button"
                onClick={() => setVista('lista')}
                aria-pressed={vista === 'lista'}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-medium transition-colors ${
                  vista === 'lista'
                    ? 'bg-surface text-foreground shadow-sm'
                    : 'text-muted hover:text-foreground'
                }`}
              >
                <IconoLista className="size-3.5" />
                <span className="hidden sm:inline">Lista</span>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5">
          {cargando && !agenda ? (
            <div className="space-y-2">
              {[0, 1, 2, 3].map((indice) => (
                <div
                  key={indice}
                  className="h-20 animate-pulse rounded-xl border border-border bg-surface/60"
                />
              ))}
            </div>
          ) : !agenda ? (
            <div className="rounded-2xl border border-border bg-surface px-6 py-14 text-center">
              <p className="text-[14px] font-medium text-foreground">
                No pudimos cargar la agenda
              </p>
              <p className="mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed text-muted">
                Revisa la conexión con la API o vuelve a intentar.
              </p>
              <Button
                variante="secundario"
                className="mx-auto mt-4 h-9 text-[12px]"
                onClick={() => void cargar('inicial')}
              >
                Reintentar
              </Button>
            </div>
          ) : !agenda.dia ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface/60 px-6 py-14 text-center">
              <span className="mx-auto flex size-11 items-center justify-center rounded-xl border border-border bg-surface text-subtle">
                <IconoCalendario className="size-5" />
              </span>
              <p className="mt-4 text-[14px] font-medium text-foreground">
                No hay agenda generada para este día
              </p>
              <p className="mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed text-muted">
                La agenda cubre los próximos 21 días. Elige una fecha dentro del calendario
                habilitado o vuelve al día de hoy.
              </p>
              <Button
                variante="secundario"
                className="mx-auto mt-4 h-9 text-[12px]"
                onClick={() => cambiarDia(hoyBolivia())}
              >
                Ir a hoy
              </Button>
            </div>
          ) : citasFiltradas.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface/60 px-6 py-14 text-center">
              <span className="mx-auto flex size-11 items-center justify-center rounded-xl border border-border bg-surface text-subtle">
                <IconoCalendario className="size-5" />
              </span>
              <p className="mt-4 text-[14px] font-medium text-foreground">
                {agenda.citas.length === 0
                  ? 'Sin citas para este día'
                  : 'No hay citas que coincidan con los filtros'}
              </p>
              <p className="mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed text-muted">
                {agenda.citas.length === 0
                  ? puedeCrear
                    ? 'Recepción puede reservar el primer cupo con el botón Nueva cita.'
                    : 'No hay citas registradas para este día.'
                  : 'Prueba con otro profesional, estado o texto de búsqueda.'}
              </p>
              <div className="mt-4 flex justify-center gap-2">
                {filtrosActivos && (
                  <Button
                    variante="secundario"
                    className="h-9 text-[12px]"
                    onClick={limpiarFiltros}
                  >
                    Limpiar filtros
                  </Button>
                )}
                {agenda.citas.length === 0 && puedeCrear && (
                  <Button
                    className="h-9 text-[12px]"
                    onClick={() => setModalNueva(true)}
                  >
                    <IconoMas className="size-3.5" />
                    Nueva cita
                  </Button>
                )}
              </div>
            </div>
          ) : vista === 'timeline' ? (
            <AgendaTimeline
              dia={dia}
              profesionales={profesionalesTimeline}
              horarios={agenda.horarios}
              citas={citasFiltradas}
              onSeleccionar={setCitaSeleccionada}
            />
          ) : (
            <AgendaList citas={citasFiltradas} onSeleccionar={setCitaSeleccionada} />
          )}
        </div>

        {agenda && agenda.citas.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {ESTADOS.map((estado) => (
              <span
                key={estado}
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[9.5px] font-medium uppercase tracking-[0.08em] ${CLASES_ESTADO[estado]}`}
              >
                {ETIQUETAS_ESTADO[estado]}
              </span>
            ))}
          </div>
        )}

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-5 text-[11px] text-subtle">
          <span>© 2026 Smile Haven Dental</span>
          <span>
            {agenda
              ? `${citasFiltradas.length} de ${agenda.citas.length} citas visibles`
              : 'Santa Cruz, Bolivia'}
          </span>
        </footer>
      </main>

      {citaSeleccionada && (
        <CitaDrawer
          cita={citaSeleccionada}
          rol={(usuario?.rol ?? 'admin') as 'recepcion' | 'profesional' | 'admin'}
          onCerrar={() => setCitaSeleccionada(null)}
          onActualizada={alActualizarCita}
        />
      )}

      {modalNueva && (
        <NuevaCitaModal
          dia={dia}
          profesionales={agenda?.profesionales ?? []}
          onCerrar={() => setModalNueva(false)}
          onCreada={alCrearCita}
        />
      )}
    </div>
  );
}
