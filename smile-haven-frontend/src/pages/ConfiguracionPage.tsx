import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ETIQUETAS_ROL } from '../auth/tipos';
import { Backdrop } from '../components/Backdrop';
import { Brand } from '../components/Brand';
import { ThemeToggle } from '../components/ThemeToggle';
import { IconoAjustes, IconoMas, IconoRefrescar, IconoSalir } from '../components/icons';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Field';
import { actualizarTratamiento, crearTratamiento, listarTratamientos } from '../lib/api';
import type { Tratamiento } from '../lib/agenda';
import { mensajeDeError } from '../lib/errors';

const DURACIONES = [15, 30, 45, 60, 75, 90, 120, 150, 180, 210, 240];

function duracionValida(valor: number) {
  return Number.isInteger(valor) && valor >= 15 && valor <= 240 && valor % 15 === 0;
}

export function ConfiguracionPage() {
  const { usuario, cerrarSesion } = useAuth();
  const [tratamientos, setTratamientos] = useState<Tratamiento[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [saliendo, setSaliendo] = useState(false);
  const [guardandoId, setGuardandoId] = useState<string | null>(null);

  const [nombre, setNombre] = useState('');
  const [duracionMin, setDuracionMin] = useState(45);
  const [creando, setCreando] = useState(false);
  const [errorCrear, setErrorCrear] = useState<string | null>(null);

  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [nombreEdit, setNombreEdit] = useState('');
  const [duracionEdit, setDuracionEdit] = useState(45);
  const [errorEdit, setErrorEdit] = useState<string | null>(null);

  async function cargar() {
    setCargando(true);
    setError(null);
    try {
      setTratamientos(await listarTratamientos({ incluirInactivos: true }));
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => { void cargar(); }, []);

  async function alSalir() {
    setSaliendo(true);
    try { await cerrarSesion(); } finally { setSaliendo(false); }
  }

  async function alCrear(e: React.FormEvent) {
    e.preventDefault();
    const nombreLimpio = nombre.trim().replace(/\s+/g, ' ');
    if (nombreLimpio.length < 2) { setErrorCrear('Escribe el nombre del tratamiento.'); return; }
    if (!duracionValida(duracionMin)) { setErrorCrear('La duración debe ser múltiplo de 15 (15 a 240).'); return; }
    setCreando(true); setErrorCrear(null);
    try {
      const creado = await crearTratamiento({ nombre: nombreLimpio, duracionMin });
      setTratamientos((prev) => [...prev, creado].sort((a,b)=>a.nombre.localeCompare(b.nombre,'es')));
      setNombre(''); setDuracionMin(45); setAviso('Tratamiento creado.');
    } catch (e2) { setErrorCrear(mensajeDeError(e2)); } finally { setCreando(false); }
  }

  function iniciarEdicion(t: Tratamiento) {
    setEditandoId(t.id); setNombreEdit(t.nombre); setDuracionEdit(t.duracionMin); setErrorEdit(null);
  }

  async function guardarEdicion(t: Tratamiento) {
    const nombreLimpio = nombreEdit.trim().replace(/\s+/g, ' ');
    if (nombreLimpio.length < 2) { setErrorEdit('Escribe el nombre del tratamiento.'); return; }
    if (!duracionValida(duracionEdit)) { setErrorEdit('La duración debe ser múltiplo de 15 (15 a 240).'); return; }
    setGuardandoId(t.id); setErrorEdit(null);
    try {
      const actualizado = await actualizarTratamiento(t.id, { nombre: nombreLimpio, duracionMin: duracionEdit });
      setTratamientos((prev) => prev.map((x) => x.id === t.id ? actualizado : x).sort((a,b)=>a.nombre.localeCompare(b.nombre,'es')));
      setEditandoId(null); setAviso('Tratamiento actualizado.');
    } catch (e) { setErrorEdit(mensajeDeError(e)); } finally { setGuardandoId(null); }
  }

  async function alternarActivo(t: Tratamiento) {
    setGuardandoId(t.id); setError(null);
    try {
      const actualizado = await actualizarTratamiento(t.id, { activo: !t.activo });
      setTratamientos((prev) => prev.map((x) => x.id === t.id ? actualizado : x));
      setAviso(actualizado.activo ? 'Tratamiento activado.' : 'Tratamiento desactivado. Ya no aparecerá al reservar.');
    } catch (e) { setError(mensajeDeError(e)); } finally { setGuardandoId(null); }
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
              <Link to="/panel" className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground">Panel</Link>
              <Link to="/agenda" className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground">Agenda</Link>
              <span aria-current="page" className="rounded-lg bg-surface-2 px-2.5 py-1.5 text-[12.5px] font-medium text-foreground">Configuración</span>
            </nav>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="mr-1 hidden items-center gap-2 rounded-full border border-border bg-surface px-2.5 py-1 md:flex">
              <span className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-[8px] font-semibold text-primary">A</span>
              <span className="max-w-[150px] truncate text-[10.5px] text-muted">{usuario?.correo}</span>
            </div>
            <ThemeToggle />
            <Button variante="fantasma" className="h-9 px-2.5 text-[12.5px]" onClick={() => void alSalir()} cargando={saliendo} aria-label="Cerrar sesión">
              <IconoSalir className="size-4" /><span className="hidden sm:inline">Salir</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1280px] px-4 pb-12 pt-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-2.5 py-1 text-[9.5px] font-medium uppercase tracking-[0.16em] text-muted">
              <span className="size-1.5 rounded-full bg-primary" />{usuario ? ETIQUETAS_ROL[usuario.rol] : 'Configuración'}
            </div>
            <h1 className="mt-3 text-[1.8rem] font-semibold tracking-[-0.035em] text-foreground sm:text-[2.1rem]">Configuración</h1>
            <p className="mt-1.5 text-[12.5px] text-muted">Tratamientos disponibles para la agenda. La duración es de atención (múltiplo de 15, 15–240 min). Los márgenes de llegada/salida siguen siendo 15 min.</p>
          </div>
          <Button variante="secundario" onClick={() => void cargar()} cargando={cargando} className="h-10 px-3 text-[12.5px]">
            <IconoRefrescar className="size-4" /><span>Actualizar</span>
          </Button>
        </div>

        {aviso && <div className="mt-4 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-3 text-[12.5px] text-emerald-800 dark:text-emerald-200">{aviso}</div>}
        {error && <div className="mt-4"><Alert>{error}</Alert></div>}

        <section className="mt-6 grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start">
          <form onSubmit={alCrear} className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-foreground"><IconoAjustes className="size-4 text-primary" />Nuevo tratamiento</div>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">Se usará en nuevas reservas. Desactivar oculta el tratamiento sin afectar citas existentes.</p>
            <div className="mt-4 space-y-4">
              <Field id="trat-nombre" etiqueta="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej. Limpieza dental" maxLength={120} />
              <label className="block space-y-1.5">
                <span className="block text-[12.5px] font-medium text-foreground/85">Duración (minutos)</span>
                <select value={duracionMin} onChange={(e)=>setDuracionMin(Number(e.target.value))} className="h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-[14px] text-foreground outline-none focus:border-primary/70 focus:ring-4 focus:ring-primary/10">
                  {DURACIONES.map((m) => <option key={m} value={m}>{m} min</option>)}
                </select>
                <span className="block text-[11.5px] text-subtle">Atención. Múltiplo de 15, entre 15 y 240.</span>
              </label>
              {errorCrear && <Alert>{errorCrear}</Alert>}
              <Button type="submit" cargando={creando} className="w-full"><IconoMas className="size-4" />Crear tratamiento</Button>
            </div>
          </form>

          <div className="rounded-2xl border border-border bg-surface overflow-hidden">
            <div className="border-b border-border px-5 py-4">
              <p className="text-[13px] font-semibold text-foreground">Tratamientos</p>
              <p className="mt-0.5 text-[11.5px] text-muted">{tratamientos.length} en total · {tratamientos.filter(t=>t.activo).length} activos</p>
            </div>
            {cargando ? (
              <div className="p-5 space-y-2">{[0,1,2].map(i=><div key={i} className="h-14 animate-pulse rounded-xl bg-surface-2" />)}</div>
            ) : tratamientos.length === 0 ? (
              <div className="px-6 py-12 text-center text-[13px] text-muted">No hay tratamientos registrados.</div>
            ) : (
              <ul className="divide-y divide-border">
                {tratamientos.map((t) => {
                  const editando = editandoId === t.id;
                  const ocupado = guardandoId === t.id;
                  return (
                    <li key={t.id} className="px-4 py-3.5 sm:px-5">
                      {editando ? (
                        <div className="space-y-3">
                          <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
                            <Field id={`n-${t.id}`} etiqueta="Nombre" value={nombreEdit} onChange={(e)=>setNombreEdit(e.target.value)} />
                            <label className="block space-y-1.5">
                              <span className="block text-[12.5px] font-medium text-foreground/85">Duración</span>
                              <select value={duracionEdit} onChange={(e)=>setDuracionEdit(Number(e.target.value))} className="h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-[14px] text-foreground outline-none focus:border-primary/70 focus:ring-4 focus:ring-primary/10">
                                {DURACIONES.map((m) => <option key={m} value={m}>{m} min</option>)}
                              </select>
                            </label>
                          </div>
                          {errorEdit && <Alert>{errorEdit}</Alert>}
                          <div className="flex gap-2">
                            <Button onClick={() => void guardarEdicion(t)} cargando={ocupado} className="h-9 px-3 text-[12px]">Guardar</Button>
                            <Button variante="secundario" onClick={() => setEditandoId(null)} className="h-9 px-3 text-[12px]">Cancelar</Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className={`truncate text-[13px] font-semibold ${t.activo ? 'text-foreground' : 'text-muted'}`}>{t.nombre}</p>
                              <span className={`rounded-full border px-2 py-0.5 text-[9.5px] font-medium uppercase tracking-[0.1em] ${t.activo ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'border-border bg-surface-2 text-subtle'}`}>{t.activo ? 'Activo' : 'Inactivo'}</span>
                            </div>
                            <p className="mt-0.5 text-[11.5px] text-muted">{t.duracionMin} min de atención · margen fijo 15/15 min</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button variante="secundario" className="h-8 px-2.5 text-[11.5px]" onClick={() => iniciarEdicion(t)}>Editar</Button>
                            <Button variante="fantasma" className="h-8 px-2.5 text-[11.5px]" cargando={ocupado} onClick={() => void alternarActivo(t)}>
                              {t.activo ? 'Desactivar' : 'Activar'}
                            </Button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-5 text-[11px] text-subtle">
          <span>© 2026 Smile Haven Dental</span>
          <span>Santa Cruz, Bolivia</span>
        </footer>
      </main>
    </div>
  );
}
