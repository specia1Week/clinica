import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ETIQUETAS_ROL } from '../auth/tipos';
import { Backdrop } from '../components/Backdrop';
import { Brand } from '../components/Brand';
import { ThemeToggle } from '../components/ThemeToggle';
import { IconoCalendario, IconoRefrescar, IconoSalir } from '../components/icons';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { obtenerResumenReportes } from '../lib/api';
import type { ReporteResumen } from '../lib/agenda';
import { hoyBolivia, sumarDiasIso } from '../lib/agenda';
import { mensajeDeError } from '../lib/errors';

export function ReportesPage() {
  const { usuario, cerrarSesion } = useAuth();
  const hoy = hoyBolivia();
  const [desde, setDesde] = useState(sumarDiasIso(hoy, -6));
  const [hasta, setHasta] = useState(hoy);
  const [reporte, setReporte] = useState<ReporteResumen | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saliendo, setSaliendo] = useState(false);

  async function cargar() {
    setCargando(true); setError(null);
    try { setReporte(await obtenerResumenReportes({ desde, hasta })); }
    catch (e) { setError(mensajeDeError(e)); }
    finally { setCargando(false); }
  }

  useEffect(() => { void cargar(); }, [desde, hasta]);

  async function alSalir() { setSaliendo(true); try { await cerrarSesion(); } finally { setSaliendo(false); } }
  if (!usuario) return null;

  const p = reporte?.porEstado;

  return (
    <div className="relative min-h-dvh">
      <Backdrop />
      <header className="sticky top-0 z-20 border-b border-border/80 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <Brand />
          <div className="flex items-center gap-1.5">
            <Link to="/agenda" className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground sm:px-3">
              <IconoCalendario className="size-4" /><span className="hidden sm:inline">Agenda</span>
            </Link>
            <ThemeToggle />
            <Button variante="fantasma" onClick={alSalir} cargando={saliendo} aria-label="Cerrar sesión" className="h-9 px-2.5 text-[13px] sm:px-3">
              <IconoSalir className="size-4" /><span className="hidden sm:inline">Cerrar sesión</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 pb-16 pt-8 sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-subtle">Gestión</p>
            <h1 className="mt-2 text-[2rem] font-semibold tracking-[-0.035em] text-foreground">Reportes</h1>
            <p className="mt-1 text-[13px] text-muted">Resumen operativo por rango. {ETIQUETAS_ROL[usuario.rol]}.</p>
          </div>
          <button type="button" onClick={() => void cargar()} className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-[12.5px] font-medium text-muted hover:bg-surface-2 hover:text-foreground">
            <IconoRefrescar className="size-4" /> Actualizar
          </button>
        </div>

        <div className="mt-6 flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-surface p-4">
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-medium text-muted">Desde</span>
            <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className="h-10 rounded-lg border border-border bg-surface px-2.5 text-[13px] text-foreground" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-medium text-muted">Hasta</span>
            <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className="h-10 rounded-lg border border-border bg-surface px-2.5 text-[13px] text-foreground" />
          </label>
          <p className="pb-2 text-[11px] text-subtle">Rango en hora de Bolivia (máx. 90 días). Sin datos de pacientes.</p>
        </div>

        {error && <div className="mt-5"><Alert>{error}</Alert></div>}
        {cargando && !reporte && <p className="mt-6 text-[13px] text-muted">Cargando reporte?</p>}

        {reporte && p && (
          <div className="mt-6 space-y-6">
            <section>
              <h2 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-subtle">Citas del período por estado</h2>
              <p className="mt-1 text-[11px] text-muted">Cuenta citas cuya fecha/hora de inicio cae dentro del rango.</p>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {([
                  ['Por confirmar', p.por_confirmar],
                  ['Confirmadas', p.confirmada],
                  ['En atención', p.atendiendo],
                  ['Completadas', p.completada],
                  ['Canceladas', p.cancelada],
                ] as const).map(([label, val]) => (
                  <div key={label} className="rounded-xl border border-border bg-surface p-4">
                    <p className="text-[10px] uppercase tracking-[0.12em] text-subtle">{label}</p>
                    <p className="mt-1 text-[24px] font-semibold tabular-nums text-foreground">{val}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-subtle">Canceladas en el período</h2>
              <p className="mt-1 text-[11px] text-muted">Cuenta cancelaciones cuya marca de cancelación cae dentro del rango (puede diferir de «canceladas por estado»).</p>
              <p className="mt-3 text-[28px] font-semibold tabular-nums text-foreground">{reporte.canceladas}</p>
            </section>

            <section>
              <h2 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-subtle">Ocupación por día</h2>
              <p className="mt-1 text-[11px] text-muted">Minutos agendados (sin márgenes) sobre la jornada disponible. Porcentaje vacío si no hay jornada.</p>
              <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-surface">
                <table className="min-w-full text-left text-[12.5px]">
                  <thead className="bg-surface-2/60 text-[10.5px] uppercase tracking-[0.12em] text-subtle">
                    <tr><th className="px-4 py-3">Día</th><th className="px-4 py-3">Agendados</th><th className="px-4 py-3">Jornada</th><th className="px-4 py-3">Ocupación</th></tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {reporte.ocupacion.map((d) => (
                      <tr key={d.dia}>
                        <td className="px-4 py-3 tabular-nums text-foreground">{d.dia}</td>
                        <td className="px-4 py-3 tabular-nums text-muted">{d.minutosAgendados} min</td>
                        <td className="px-4 py-3 tabular-nums text-muted">{d.minutosJornada} min</td>
                        <td className="px-4 py-3 tabular-nums font-medium text-foreground">{d.porcentaje === null ? '?' : `${d.porcentaje}%`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <h2 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-subtle">Por profesional</h2>
              <p className="mt-1 text-[11px] text-muted">Citas del período (por inicio) asignadas a cada profesional.</p>
              <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-surface">
                <table className="min-w-full text-left text-[12.5px]">
                  <thead className="bg-surface-2/60 text-[10.5px] uppercase tracking-[0.12em] text-subtle">
                    <tr><th className="px-4 py-3">Profesional</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Canceladas (en el período)</th></tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {reporte.porProfesional.map((p) => (
                      <tr key={p.profesionalId}>
                        <td className="px-4 py-3 font-medium text-foreground">{p.nombre}</td>
                        <td className="px-4 py-3 tabular-nums text-muted">{p.total}</td>
                        <td className="px-4 py-3 tabular-nums text-muted">{p.canceladas}</td>
                      </tr>
                    ))}
                    {reporte.porProfesional.length === 0 && (
                      <tr><td className="px-4 py-3 text-muted" colSpan={3}>Sin profesionales registrados.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
