import { useState, type ComponentType, type SVGProps } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ETIQUETAS_ROL, type RolUsuario } from '../auth/tipos';
import { Backdrop } from '../components/Backdrop';
import { Brand } from '../components/Brand';
import { ThemeToggle } from '../components/ThemeToggle';
import {
  IconoAjustes,
  IconoCalendario,
  IconoFlechaDerecha,
  IconoGrafico,
  IconoSalir,
  IconoUsuarios,
  IconoCheck,
} from '../components/icons';
import { Button } from '../components/ui/Button';
import { nombreMostrado } from '../lib/validacionRegistro';

type IconoComponente = ComponentType<SVGProps<SVGSVGElement>>;

interface Modulo {
  titulo: string;
  descripcion: string;
  Icono: IconoComponente;
  ruta: string;
}

const MODULOS: Record<RolUsuario, Modulo[]> = {
  paciente: [
    {
      titulo: 'Reservar cita',
      descripcion: 'Elige un tratamiento, un día y un horario disponible.',
      Icono: IconoCalendario,
      ruta: '/reservar',
    },
    {
      titulo: 'Mis citas',
      descripcion: 'Consulta el estado de tus citas y cancela con anticipación.',
      Icono: IconoCheck,
      ruta: '/mis-citas',
    },
  ],
  recepcion: [
    {
      titulo: 'Agenda del día',
      descripcion: 'Citas, disponibilidad y confirmaciones del día.',
      Icono: IconoCalendario,
      ruta: '/agenda',
    },
    {
      titulo: 'Pacientes',
      descripcion: 'Búsqueda y consulta de datos de contacto.',
      Icono: IconoUsuarios,
      ruta: '/pacientes',
    },
    {
      titulo: 'Reportes',
      descripcion: 'Ocupación y resumen por rango de fechas.',
      Icono: IconoGrafico,
      ruta: '/reportes',
    },
  ],
  profesional: [
    {
      titulo: 'Mi agenda',
      descripcion: 'Tus citas del día y la semana.',
      Icono: IconoCalendario,
      ruta: '/agenda',
    },
    {
      titulo: 'Pacientes',
      descripcion: 'Consulta datos de contacto de pacientes.',
      Icono: IconoUsuarios,
      ruta: '/pacientes',
    },
  ],
  admin: [
    {
      titulo: 'Agenda del día',
      descripcion: 'Citas y disponibilidad de la clínica.',
      Icono: IconoCalendario,
      ruta: '/agenda',
    },
    {
      titulo: 'Reportes',
      descripcion: 'Ocupación y resumen por rango de fechas.',
      Icono: IconoGrafico,
      ruta: '/reportes',
    },
    {
      titulo: 'Configuración',
      descripcion: 'Tratamientos y parámetros de la clínica.',
      Icono: IconoAjustes,
      ruta: '/configuracion',
    },
  ],
};

export function PanelPage() {
  const { usuario, cerrarSesion } = useAuth();
  const [saliendo, setSaliendo] = useState(false);

  if (!usuario) return null;

  const rol = usuario.rol;
  const nombrePila = nombreMostrado(usuario.paciente?.nombre ?? usuario.paciente?.nombreCompleto ?? '');
  const saludo = nombrePila ? `Hola, ${nombrePila}` : 'Hola de nuevo';
  const modulos = MODULOS[rol];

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

      <header className="sticky top-0 z-20 border-b border-border/80 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-5 sm:px-8">
          <Brand />
          <div className="flex items-center gap-1.5">
            {rol !== 'paciente' && (
              <Link
                to="/agenda"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-3"
              >
                <IconoCalendario className="size-4" />
                <span className="hidden sm:inline">Agenda</span>
              </Link>
            )}
            <ThemeToggle />
            <Button
              variante="fantasma"
              onClick={alSalir}
              cargando={saliendo}
              aria-label="Cerrar sesión"
              className="h-9 px-2.5 text-[13px] sm:px-3"
            >
              <IconoSalir className="size-4" />
              <span className="hidden sm:inline">Cerrar sesión</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-5 pb-16 pt-10 sm:px-8">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-muted">
            <span className="size-1.5 rounded-full bg-primary" />
            {ETIQUETAS_ROL[rol]}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-subtle">
            <span className="size-1.5 rounded-full bg-success" />
            Sesión activa
          </span>
        </div>

        <h1 className="mt-5 text-[2rem] font-semibold tracking-[-0.035em] text-foreground sm:text-[2.3rem]">
          {saludo}
        </h1>
        <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-muted">
          {rol === 'paciente'
            ? 'Reserva tu próxima cita o revisa el estado de las que ya tienes.'
            : 'Accede a los módulos disponibles para tu rol.'}
        </p>

        <section className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          <div>
            <h2 className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-subtle">
              Módulos de {ETIQUETAS_ROL[rol].toLowerCase()}
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {modulos.map(({ titulo, descripcion, Icono, ruta }) => (
                <Link
                  key={titulo}
                  to={ruta}
                  className="group rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-border-strong hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-surface-2 text-muted transition-colors group-hover:border-primary/30 group-hover:text-primary">
                      <Icono className="size-4" />
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[9.5px] font-medium uppercase tracking-[0.12em] text-primary">
                      Abrir
                      <IconoFlechaDerecha className="size-3" />
                    </span>
                  </div>
                  <p className="mt-3 text-[13.5px] font-medium text-foreground">{titulo}</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted">{descripcion}</p>
                </Link>
              ))}
            </div>
          </div>

          {rol !== 'paciente' && <aside className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-subtle">Tu cuenta</div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2 py-0.5 text-[10px] font-medium text-muted">
                <span className="size-1.5 rounded-full bg-success" />
                Activa
              </span>
            </div>

            <dl className="mt-4 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <dt className="text-[12px] text-muted">Correo</dt>
                <dd className="max-w-[190px] break-all text-right text-[12px] font-medium text-foreground">{usuario.correo}</dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-[12px] text-muted">Rol</dt>
                <dd className="text-right text-[12px] font-medium text-foreground">{ETIQUETAS_ROL[rol]}</dd>
              </div>
              {usuario.paciente && (
                <>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-[12px] text-muted">Nombre</dt>
                    <dd className="max-w-[190px] text-right text-[12px] font-medium text-foreground">{usuario.paciente.nombreCompleto || usuario.paciente.nombre}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-[12px] text-muted">Celular</dt>
                    <dd className="text-right text-[12px] font-medium text-foreground">{usuario.paciente.celular}</dd>
                  </div>
                </>
              )}
            </dl>
          </aside>}
        </section>

        <footer className="mt-14 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-6 text-[11px] text-subtle">
          <span>© 2026 Smile Haven Dental</span>
          <span>Santa Cruz, Bolivia</span>
        </footer>
      </main>
    </div>
  );
}
