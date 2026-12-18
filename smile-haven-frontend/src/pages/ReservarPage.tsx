import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Backdrop } from '../components/Backdrop';
import { Brand } from '../components/Brand';
import { ThemeToggle } from '../components/ThemeToggle';
import { IconoCalendario, IconoChevronIzquierda, IconoCheck } from '../components/icons';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { ApiError, crearCita, listarTratamientos, obtenerDisponibilidad } from '../lib/api';
import { formatearFechaLarga, hoyBolivia, sumarDiasIso, type CitaDetalle, type SlotDisponible, type Tratamiento } from '../lib/agenda';
import { mensajeDeError } from '../lib/errors';

export function ReservarPage() {
  const [tratamientos, setTratamientos] = useState<Tratamiento[]>([]);
  const [tratamientoId, setTratamientoId] = useState('');
  const [dia, setDia] = useState(hoyBolivia());
  const [slots, setSlots] = useState<SlotDisponible[]>([]);
  const [seleccion, setSeleccion] = useState<SlotDisponible | null>(null);
  const [citaCreada, setCitaCreada] = useState<CitaDetalle | null>(null);
  const [paso, setPaso] = useState<1 | 2 | 3>(1);
  const [cargandoTratamientos, setCargandoTratamientos] = useState(true);
  const [cargandoSlots, setCargandoSlots] = useState(false);
  const [reservando, setReservando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reintento, setReintento] = useState(0);

  useEffect(() => {
    let activo = true;
    listarTratamientos().then((lista) => {
      if (activo) setTratamientos(lista.filter((item) => item.activo !== false));
    }).catch((fallo) => {
      if (activo) setError(mensajeDeError(fallo));
    }).finally(() => {
      if (activo) setCargandoTratamientos(false);
    });
    return () => { activo = false; };
  }, []);

  useEffect(() => {
    if (paso !== 2 || !tratamientoId) return;
    let activo = true;
    setCargandoSlots(true);
    setError(null);
    setSeleccion(null);
    obtenerDisponibilidad({ dia, tratamientoId }).then((respuesta) => {
      if (activo) setSlots(respuesta.slots);
    }).catch((fallo) => {
      if (activo) setError(mensajeDeError(fallo));
    }).finally(() => {
      if (activo) setCargandoSlots(false);
    });
    return () => { activo = false; };
  }, [paso, tratamientoId, dia, reintento]);

  const horas = useMemo(() => {
    const porHora = new Map<string, SlotDisponible>();
    const minimo = Date.now() + 12 * 60 * 60 * 1000;
    for (const slot of slots) {
      const llegada = new Date(`${dia}T${slot.hora}:00-04:00`).getTime();
      if (llegada >= minimo && !porHora.has(slot.hora)) porHora.set(slot.hora, slot);
    }
    return [...porHora.values()].sort((a, b) => a.hora.localeCompare(b.hora));
  }, [slots, dia]);

  async function reservar() {
    if (!seleccion || !tratamientoId) return;
    setReservando(true);
    setError(null);
    try {
      const cita = await crearCita(
        { tratamientoId, horarioId: seleccion.horarioId },
        crypto.randomUUID(),
      );
      setCitaCreada(cita);
      setPaso(3);
    } catch (fallo) {
      if (fallo instanceof ApiError && fallo.codigo === 'HORARIO_NO_DISPONIBLE') {
        setError('Ese horario acaba de ocuparse. Elige otro horario o vuelve a consultar este día.');
        setPaso(2);
        setReintento((valor) => valor + 1);
      } else {
        setError(mensajeDeError(fallo));
      }
    } finally {
      setReservando(false);
    }
  }

  const tratamiento = tratamientos.find((item) => item.id === tratamientoId);
  const fechaMaxima = sumarDiasIso(hoyBolivia(), 21);

  return (
    <div className="relative min-h-dvh">
      <Backdrop />
      <header className="sticky top-0 z-20 border-b border-border/80 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-5 sm:px-8">
          <Brand />
          <div className="flex items-center gap-2"><Link className="text-sm text-muted hover:text-foreground" to="/panel">Panel</Link><ThemeToggle /></div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-5 pb-16 pt-10 sm:px-8">
        <Link to="/panel" className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground"><IconoChevronIzquierda className="size-4" /> Volver al panel</Link>
        <p className="mt-7 text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">Reserva en 3 pasos</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Reservar cita</h1>
        <div className="mt-6 flex gap-2" aria-label={`Paso ${paso} de 3`}>
          {[1, 2, 3].map((numero) => <div key={numero} className={`h-1.5 flex-1 rounded-full ${paso >= numero ? 'bg-primary' : 'bg-border'}`} />)}
        </div>

        {error && <div className="mt-5"><Alert>{error}</Alert></div>}

        {paso === 1 && (
          <section className="mt-7" aria-labelledby="titulo-tratamiento">
            <h2 id="titulo-tratamiento" className="text-lg font-semibold text-foreground">1. Elige un tratamiento</h2>
            {cargandoTratamientos ? <div className="mt-4 space-y-3" aria-label="Cargando tratamientos" aria-busy="true">{[1, 2, 3].map((n) => <div key={n} className="h-16 animate-pulse rounded-xl bg-surface-2" />)}</div> : tratamientos.length === 0 ? <p className="mt-4 text-sm text-muted">No hay tratamientos disponibles por ahora.</p> : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {tratamientos.map((item) => <label key={item.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 focus-within:ring-2 focus-within:ring-ring ${tratamientoId === item.id ? 'border-primary bg-primary/5' : 'border-border bg-surface'}`}>
                  <input type="radio" name="tratamiento" value={item.id} checked={tratamientoId === item.id} onChange={() => setTratamientoId(item.id)} className="mt-1 accent-primary" />
                  <span><span className="block text-sm font-medium text-foreground">{item.nombre}</span><span className="mt-1 block text-xs text-muted">{item.duracionMin} minutos</span></span>
                </label>)}
              </div>
            )}
            <Button className="mt-5 w-full sm:w-auto" onClick={() => { setError(null); setPaso(2); }} disabled={!tratamientoId || cargandoTratamientos}>Continuar</Button>
          </section>
        )}

        {paso === 2 && (
          <section className="mt-7" aria-labelledby="titulo-horario">
            <h2 id="titulo-horario" className="text-lg font-semibold text-foreground">2. Elige día y hora de llegada</h2>
            <p className="mt-1 text-sm text-muted">{tratamiento?.nombre ?? 'Tratamiento'} · hora local de Bolivia</p>
            <label className="mt-5 block max-w-xs"><span className="mb-1.5 block text-sm font-medium text-foreground">Día</span><input type="date" min={hoyBolivia()} max={fechaMaxima} value={dia} onChange={(event) => setDia(event.target.value)} className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label>
            {cargandoSlots ? <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5" aria-label="Cargando horarios" aria-busy="true">{Array.from({ length: 10 }, (_, i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-surface-2" />)}</div> : horas.length === 0 ? <p className="mt-5 rounded-xl border border-border bg-surface p-4 text-sm text-muted">No hay cupos disponibles para ese día con la anticipación requerida. Prueba otro día.</p> : (
              <fieldset className="mt-5"><legend className="mb-2 text-sm font-medium text-foreground">Horarios disponibles</legend><div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {horas.map((slot) => <label key={slot.horarioId} className={`cursor-pointer rounded-lg border text-center focus-within:ring-2 focus-within:ring-ring ${seleccion?.hora === slot.hora ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-surface text-foreground'}`}><input className="sr-only" type="radio" name="horario" checked={seleccion?.hora === slot.hora} onChange={() => setSeleccion(slot)} /><span className="block px-2 py-2.5 text-sm font-semibold">{slot.hora}</span></label>)}
              </div></fieldset>
            )}
            <div className="mt-6 flex flex-wrap gap-2"><Button variante="secundario" onClick={() => { setError(null); setPaso(1); }}>Atrás</Button><Button onClick={() => { setError(null); setPaso(3); }} disabled={!seleccion}>Ver resumen</Button></div>
          </section>
        )}

        {paso === 3 && !citaCreada && (
          <section className="mt-7" aria-labelledby="titulo-resumen">
            <h2 id="titulo-resumen" className="text-lg font-semibold text-foreground">3. Confirma la solicitud</h2>
            <div className="mt-4 rounded-2xl border border-border bg-surface p-5">
              <p className="text-sm font-medium text-foreground">{tratamiento?.nombre}</p>
              <p className="mt-2 flex items-center gap-2 text-sm text-muted"><IconoCalendario className="size-4" />{formatearFechaLarga(dia)} · llegada {seleccion?.hora}</p>
            </div>
            <p className="mt-3 text-sm text-muted">La hora indicada es la hora de llegada.</p>
            <div className="mt-6 flex flex-wrap gap-2"><Button variante="secundario" onClick={() => { setError(null); setPaso(2); }}>Cambiar horario</Button><Button onClick={() => void reservar()} cargando={reservando}>Confirmar solicitud</Button></div>
          </section>
        )}

        {citaCreada && (
          <section className="mt-8 rounded-2xl border border-primary/30 bg-surface p-6" aria-live="polite">
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><IconoCheck className="size-5" /></span>
            <h2 className="mt-4 text-xl font-semibold text-foreground">Solicitud recibida</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">Por confirmar: la clínica te confirmará la cita por teléfono.</p>
            <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2"><div><dt className="text-muted">Código</dt><dd className="mt-1 font-semibold text-foreground">{citaCreada.codigo}</dd></div><div><dt className="text-muted">Estado</dt><dd className="mt-1 font-semibold text-foreground">Por confirmar</dd></div><div><dt className="text-muted">Día y llegada</dt><dd className="mt-1 font-semibold text-foreground">{formatearFechaLarga(citaCreada.fecha)} · {citaCreada.llegada}</dd></div></dl>
            <Link to="/mis-citas" className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Ver mis citas</Link>
          </section>
        )}
      </main>
    </div>
  );
}
