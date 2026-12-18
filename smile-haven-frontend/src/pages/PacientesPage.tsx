import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ETIQUETAS_ROL } from '../auth/tipos';
import { Backdrop } from '../components/Backdrop';
import { Brand } from '../components/Brand';
import {
  IconoBuscar,
  IconoCalendario,
  IconoRefrescar,
  IconoSalir,
  IconoTelefono,
  IconoUsuario,
} from '../components/icons';
import { ThemeToggle } from '../components/ThemeToggle';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { buscarPacientes } from '../lib/api';
import type { PacienteResumen } from '../lib/agenda';
import { mensajeDeError } from '../lib/errors';

export function PacientesPage() {
  const { usuario, cerrarSesion } = useAuth();
  const [busqueda, setBusqueda] = useState('');
  const [pacientes, setPacientes] = useState<PacienteResumen[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const [saliendo, setSaliendo] = useState(false);

  useEffect(() => {
    let activa = true;
    setCargando(true);
    setError(null);

    const temporizador = window.setTimeout(() => {
      buscarPacientes(busqueda)
        .then((datos) => {
          if (activa) setPacientes(datos);
        })
        .catch((fallo) => {
          if (activa) setError(mensajeDeError(fallo));
        })
        .finally(() => {
          if (activa) setCargando(false);
        });
    }, 250);

    return () => {
      activa = false;
      window.clearTimeout(temporizador);
    };
  }, [busqueda, intento]);

  async function alSalir() {
    setSaliendo(true);
    try {
      await cerrarSesion();
    } finally {
      setSaliendo(false);
    }
  }

  return (
    <div className="relative min-h-dvh">
      <Backdrop />

      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-4">
            <Brand />
            <span className="hidden h-6 w-px bg-border sm:block" />
            <nav aria-label="Navegación principal" className="hidden items-center gap-1 sm:flex">
              <Link
                to="/panel"
                className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
              >
                Panel
              </Link>
              <Link
                to="/agenda"
                className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
              >
                Agenda
              </Link>
              <span
                aria-current="page"
                className="rounded-lg bg-surface-2 px-2.5 py-1.5 text-[12.5px] font-medium text-foreground"
              >
                Pacientes
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="mr-1 hidden items-center gap-2 rounded-full border border-border bg-surface px-2.5 py-1 md:flex">
              <span className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-[8px] font-semibold text-primary">
                {usuario?.rol === 'recepcion' ? 'R' : 'P'}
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

      <main className="mx-auto w-full max-w-[1280px] px-4 pb-12 pt-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-2.5 py-1 text-[9.5px] font-medium uppercase tracking-[0.16em] text-muted">
              <span className="size-1.5 rounded-full bg-primary" />
              {usuario ? ETIQUETAS_ROL[usuario.rol] : 'Pacientes'}
            </div>
            <h1 className="mt-3 text-[1.8rem] font-semibold tracking-[-0.035em] text-foreground sm:text-[2.1rem]">
              Pacientes
            </h1>
            <p className="mt-1.5 text-[12.5px] text-muted">
              Consulta pacientes registrados y sus datos de contacto.
            </p>
          </div>

          <Button
            variante="secundario"
            onClick={() => setIntento((actual) => actual + 1)}
            cargando={cargando}
            className="h-10 px-3 text-[12.5px]"
          >
            <IconoRefrescar className="size-4" />
            <span>Actualizar</span>
          </Button>
        </div>

        <section className="mt-6 rounded-2xl border border-border bg-surface p-3 sm:p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 flex-1">
              <label
                htmlFor="buscar-pacientes"
                className="mb-1.5 block text-[11.5px] font-medium text-muted"
              >
                Buscar por nombre o celular
              </label>
              <div className="relative">
                <IconoBuscar className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
                <input
                  id="buscar-pacientes"
                  type="search"
                  value={busqueda}
                  onChange={(evento) => setBusqueda(evento.target.value)}
                  placeholder="Ej. María o 71234567"
                  autoComplete="off"
                  className="h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-[13px] text-foreground outline-none placeholder:text-subtle/70 focus:border-primary/70 focus:ring-4 focus:ring-primary/10"
                />
              </div>
            </div>
            <p className="shrink-0 text-[11px] text-subtle" aria-live="polite">
              {cargando
                ? 'Buscando…'
                : busqueda.trim()
                  ? `${pacientes.length} resultado${pacientes.length === 1 ? '' : 's'} · hasta 20`
                  : `${pacientes.length} pacientes recientes · hasta 20`}
            </p>
          </div>
        </section>

        {error && (
          <div className="mt-4">
            <Alert>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => setIntento((actual) => actual + 1)}
                  className="font-semibold underline underline-offset-2"
                >
                  Reintentar
                </button>
              </div>
            </Alert>
          </div>
        )}

        <section className="mt-5" aria-label="Resultados de pacientes" aria-busy={cargando}>
          {cargando ? (
            <div className="space-y-2" aria-label="Cargando pacientes">
              {[0, 1, 2, 3].map((indice) => (
                <div
                  key={indice}
                  className="h-[74px] animate-pulse rounded-xl border border-border bg-surface/60"
                />
              ))}
            </div>
          ) : error ? null : pacientes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface/60 px-6 py-14 text-center">
              <span className="mx-auto flex size-11 items-center justify-center rounded-xl border border-border bg-surface text-subtle">
                <IconoUsuario className="size-5" />
              </span>
              <p className="mt-4 text-[14px] font-medium text-foreground">
                {busqueda.trim() ? 'No encontramos pacientes con esa búsqueda' : 'Aún no hay pacientes registrados'}
              </p>
              <p className="mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed text-muted">
                {busqueda.trim()
                  ? 'Prueba con otro nombre o número de celular.'
                  : 'El registro de pacientes se realiza al crear una cita desde la agenda.'}
              </p>
              {busqueda.trim() && (
                <button
                  type="button"
                  onClick={() => setBusqueda('')}
                  className="mt-4 text-[12px] font-medium text-primary hover:underline"
                >
                  Limpiar búsqueda
                </button>
              )}
            </div>
          ) : (
            <ul className="overflow-hidden rounded-2xl border border-border bg-surface">
              {pacientes.map((paciente) => (
                <li
                  key={paciente.id}
                  className="flex items-center gap-3 border-b border-border px-4 py-3.5 last:border-b-0 sm:gap-4 sm:px-5"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                    {paciente.nombre
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((parte) => parte[0] ?? '')
                      .join('')
                      .toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-foreground">
                      {paciente.nombreCompleto ?? paciente.nombre}
                    </p>
                    <p className="mt-0.5 truncate text-[11.5px] text-muted">
                      {paciente.celular}
                    </p>
                  </div>
                  <a
                    href={`tel:${paciente.celular}`}
                    aria-label={`Llamar a ${paciente.nombreCompleto ?? paciente.nombre}`}
                    className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-border px-3 text-[11.5px] font-medium text-muted transition-colors hover:border-primary/30 hover:bg-primary/5 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <IconoTelefono className="size-3.5" />
                    <span className="hidden sm:inline">Llamar</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface/70 px-4 py-3">
          <p className="text-[11.5px] leading-relaxed text-muted">
            Para registrar un paciente, inicia una nueva cita desde la agenda.
          </p>
          <Link
            to="/agenda"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-[12px] font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <IconoCalendario className="size-3.5" />
            Ir a agenda
          </Link>
        </div>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-5 text-[11px] text-subtle">
          <span>© 2026 Smile Haven Dental</span>
          <span>Santa Cruz, Bolivia</span>
        </footer>
      </main>
    </div>
  );
}
