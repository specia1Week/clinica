import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Backdrop } from '../components/Backdrop';
import { Brand } from '../components/Brand';
import { ThemeToggle } from '../components/ThemeToggle';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { cancelarCita, listarMisCitas, type CitasPaciente } from '../lib/api';
import { ETIQUETAS_ESTADO, formatearFechaLarga, type CitaDetalle } from '../lib/agenda';
import { mensajeDeError } from '../lib/errors';

function TarjetaCita({ cita, alCancelar, cancelando }: { cita: CitaDetalle; alCancelar: (cita: CitaDetalle) => void; cancelando: boolean }) {
  const diferenciaMs = Date.parse(cita.isoLlegada) - Date.now();
  const futura = diferenciaMs >= 0;
  const cancelable = futura && (cita.estado === 'por_confirmar' || cita.estado === 'confirmada');
  const anticipacionSuficiente = diferenciaMs >= 12 * 60 * 60 * 1000;

  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h3 className="text-base font-semibold text-foreground">{cita.tratamiento.nombre}</h3><p className="mt-1 text-xs text-muted">Código: <span className="font-semibold text-foreground">{cita.codigo}</span></p></div>
        <span className="rounded-full border border-border bg-surface-2 px-2.5 py-1 text-xs font-medium text-foreground">{ETIQUETAS_ESTADO[cita.estado]}</span>
      </div>
      <dl className="mt-4 grid gap-x-5 gap-y-3 text-sm sm:grid-cols-2">
        <div><dt className="text-xs text-muted">Día y hora de llegada</dt><dd className="mt-1 font-medium text-foreground">{formatearFechaLarga(cita.fecha)} · {cita.llegada}</dd></div>
        <div><dt className="text-xs text-muted">Profesional</dt><dd className="mt-1 font-medium text-foreground">{cita.profesional.nombre}</dd></div>
      </dl>
      {cancelable && anticipacionSuficiente && <Button variante="secundario" className="mt-4" cargando={cancelando} onClick={() => alCancelar(cita)}>Cancelar cita</Button>}
      {cancelable && !anticipacionSuficiente && <p className="mt-4 rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm text-muted">Para cancelar con menos de 12 horas de anticipación, llama a la clínica.</p>}
    </article>
  );
}

export function MisCitasPage() {
  const [datos, setDatos] = useState<CitasPaciente | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelandoId, setCancelandoId] = useState<string | null>(null);

  const cargar = useCallback(async (inicial = false) => {
    if (inicial) setCargando(true);
    setError(null);
    try {
      setDatos(await listarMisCitas());
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    } finally {
      if (inicial) setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar(true);
    const intervalo = window.setInterval(() => { if (document.visibilityState === 'visible') void cargar(); }, 10_000);
    const alVolver = () => { if (document.visibilityState === 'visible') void cargar(); };
    window.addEventListener('focus', alVolver);
    return () => { window.clearInterval(intervalo); window.removeEventListener('focus', alVolver); };
  }, [cargar]);

  async function alCancelar(cita: CitaDetalle) {
    const confirmar = window.confirm(`¿Cancelar la cita ${cita.codigo} de ${cita.tratamiento.nombre} el ${formatearFechaLarga(cita.fecha)} a las ${cita.llegada}? Esta acción no se puede deshacer.`);
    if (!confirmar) return;
    setCancelandoId(cita.id);
    setError(null);
    try {
      await cancelarCita(cita.id);
      await cargar();
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    } finally {
      setCancelandoId(null);
    }
  }

  const vacio = !cargando && datos && datos.proximas.length === 0 && datos.pasadas.length === 0;

  return (
    <div className="relative min-h-dvh">
      <Backdrop />
      <header className="sticky top-0 z-20 border-b border-border/80 bg-background/80 backdrop-blur-xl"><div className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between gap-3 px-5 sm:px-8"><Brand /><div className="flex items-center gap-2"><Link className="text-sm text-muted hover:text-foreground" to="/panel">Panel</Link><ThemeToggle /></div></div></header>
      <main className="mx-auto w-full max-w-4xl px-5 pb-16 pt-10 sm:px-8">
        <Link to="/panel" className="text-sm text-muted hover:text-foreground">← Volver al panel</Link>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight text-foreground">Mis citas</h1>
        <p className="mt-2 text-sm text-muted">Los cambios de confirmación aparecen automáticamente mientras esta página está abierta.</p>
        {error && <div className="mt-5"><Alert>{error}</Alert></div>}
        {cargando ? <div className="mt-7 space-y-3" aria-label="Cargando citas" aria-busy="true">{[1, 2, 3].map((n) => <div key={n} className="h-36 animate-pulse rounded-2xl bg-surface-2" />)}</div> : vacio ? (
          <section className="mt-7 rounded-2xl border border-border bg-surface p-7 text-center"><h2 className="text-lg font-semibold text-foreground">Todavía no tienes citas</h2><p className="mt-2 text-sm text-muted">Puedes reservar una cita cuando quieras.</p><Link to="/reservar" className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Reservar cita</Link></section>
        ) : datos && (
          <div className="mt-7 space-y-8">
            <section aria-labelledby="proximas"><h2 id="proximas" className="mb-3 text-lg font-semibold text-foreground">Próximas</h2>{datos.proximas.length ? <div className="space-y-3">{datos.proximas.map((cita) => <TarjetaCita key={cita.id} cita={cita} alCancelar={(item) => void alCancelar(item)} cancelando={cancelandoId === cita.id} />)}</div> : <p className="rounded-xl border border-border bg-surface p-4 text-sm text-muted">No tienes citas próximas.</p>}</section>
            <section aria-labelledby="pasadas"><h2 id="pasadas" className="mb-3 text-lg font-semibold text-foreground">Pasadas</h2>{datos.pasadas.length ? <div className="space-y-3">{datos.pasadas.map((cita) => <TarjetaCita key={cita.id} cita={cita} alCancelar={(item) => void alCancelar(item)} cancelando={false} />)}</div> : <p className="rounded-xl border border-border bg-surface p-4 text-sm text-muted">No tienes citas pasadas.</p>}</section>
          </div>
        )}
      </main>
    </div>
  );
}
