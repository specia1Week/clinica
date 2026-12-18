import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { hoyBolivia } from '../../lib/agenda';
import { cn } from '../../lib/cn';
import {
  IconoCalendario,
  IconoChevronIzquierda,
  IconoChevronDerecha,
} from '../icons';

const DIAS_SEMANA = ['LU', 'MA', 'MI', 'JU', 'VI', 'SA', 'DO'];

interface Props {
  valor: string;
  onCambio: (valor: string) => void;
  etiquetaAccesible: string;
  className?: string;
  disabled?: boolean;
}

interface Posicion {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
}

function fechaDesdeIso(iso: string): Date {
  const [anio, mes, dia] = iso.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(anio, mes - 1, dia, 12));
}

function isoDesdeFecha(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

function inicioDeMes(fecha: Date): Date {
  return new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), 1, 12));
}

function sumarMeses(fecha: Date, meses: number): Date {
  return new Date(
    Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth() + meses, 1, 12),
  );
}

function textoFecha(iso: string): string {
  return new Intl.DateTimeFormat('es-BO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(fechaDesdeIso(iso));
}

function textoMes(fecha: Date): string {
  const texto = new Intl.DateTimeFormat('es-BO', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(fecha);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function diasDeLaGrilla(mes: Date): Date[] {
  const inicio = inicioDeMes(mes);
  const desplazamiento = (inicio.getUTCDay() + 6) % 7;
  const primerDia = new Date(
    Date.UTC(inicio.getUTCFullYear(), inicio.getUTCMonth(), 1 - desplazamiento, 12),
  );
  return Array.from({ length: 42 }, (_, indice) => {
    return new Date(
      Date.UTC(
        primerDia.getUTCFullYear(),
        primerDia.getUTCMonth(),
        primerDia.getUTCDate() + indice,
        12,
      ),
    );
  });
}

export function DateField({
  valor,
  onCambio,
  etiquetaAccesible,
  className,
  disabled = false,
}: Props) {
  const [abierto, setAbierto] = useState(false);
  const [posicion, setPosicion] = useState<Posicion | null>(null);
  const [mesVisible, setMesVisible] = useState(() => inicioDeMes(fechaDesdeIso(valor)));
  const botonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const diasRef = useRef<Record<string, HTMLButtonElement | null>>({});
  const idPanel = useId();

  const dias = diasDeLaGrilla(mesVisible);
  const hoy = hoyBolivia();

  function abrir() {
    if (disabled) return;
    const rect = botonRef.current?.getBoundingClientRect();
    if (!rect) return;

    const ancho = Math.min(292, window.innerWidth - 24);
    const espacioAbajo = window.innerHeight - rect.bottom;
    const haciaArriba = espacioAbajo < 372;

    setMesVisible(inicioDeMes(fechaDesdeIso(valor)));
    setPosicion({
      left: Math.max(12, Math.min(rect.left, window.innerWidth - ancho - 12)),
      width: ancho,
      ...(haciaArriba
        ? { bottom: window.innerHeight - rect.top + 6 }
        : { top: rect.bottom + 6 }),
    });
    setAbierto(true);
  }

  function cerrar(enfocarBoton = false) {
    setAbierto(false);
    setPosicion(null);
    if (enfocarBoton) {
      window.requestAnimationFrame(() => botonRef.current?.focus());
    }
  }

  function elegir(iso: string) {
    onCambio(iso);
    cerrar(true);
  }

  useEffect(() => {
    if (!abierto) return;

    function alPulsarFuera(evento: PointerEvent) {
      const objetivo = evento.target as Node;
      if (
        botonRef.current?.contains(objetivo) ||
        panelRef.current?.contains(objetivo)
      ) {
        return;
      }
      setAbierto(false);
      setPosicion(null);
    }

    function alPresionarTecla(evento: globalThis.KeyboardEvent) {
      if (evento.key !== 'Escape') return;
      evento.preventDefault();
      setAbierto(false);
      setPosicion(null);
      botonRef.current?.focus();
    }

    function alRedimensionar() {
      setAbierto(false);
      setPosicion(null);
    }

    document.addEventListener('pointerdown', alPulsarFuera);
    document.addEventListener('keydown', alPresionarTecla);
    window.addEventListener('resize', alRedimensionar);
    return () => {
      document.removeEventListener('pointerdown', alPulsarFuera);
      document.removeEventListener('keydown', alPresionarTecla);
      window.removeEventListener('resize', alRedimensionar);
    };
  }, [abierto]);

  useEffect(() => {
    if (!abierto) return;
    const cuadro = window.requestAnimationFrame(() => {
      diasRef.current[valor]?.focus();
    });
    return () => window.cancelAnimationFrame(cuadro);
  }, [abierto, valor]);

  function alTeclearBoton(evento: KeyboardEvent<HTMLButtonElement>) {
    if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      if (abierto) cerrar(true);
      else abrir();
    }
  }

  function moverFoco(diasMovidos: number) {
    const actual = document.activeElement;
    if (!(actual instanceof HTMLButtonElement)) return;
    const iso = actual.dataset['fecha'];
    if (!iso) return;
    const destino = new Date(fechaDesdeIso(iso).getTime() + diasMovidos * 86_400_000);
    const destinoIso = isoDesdeFecha(destino);
    if (destino.getUTCMonth() !== mesVisible.getUTCMonth()) {
      setMesVisible(inicioDeMes(destino));
    }
    window.requestAnimationFrame(() => {
      diasRef.current[destinoIso]?.focus();
    });
  }

  return (
    <div className={cn('relative min-w-0', className)}>
      <button
        ref={botonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={abierto}
        aria-controls={abierto ? idPanel : undefined}
        aria-label={`${etiquetaAccesible}: ${textoFecha(valor)}`}
        disabled={disabled}
        onClick={() => (abierto ? cerrar() : abrir())}
        onKeyDown={alTeclearBoton}
        className={cn(
          'flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-2.5 text-left text-[12.5px] text-foreground outline-none transition-colors',
          'hover:border-border-strong focus:border-primary/70 focus:ring-4 focus:ring-primary/10',
          'disabled:cursor-not-allowed disabled:opacity-60',
          abierto && 'border-primary/70 ring-4 ring-primary/10',
        )}
      >
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <IconoCalendario className="size-3.5 text-subtle" />
          {textoFecha(valor)}
        </span>
      </button>

      {abierto &&
        posicion &&
        createPortal(
          <div
            ref={panelRef}
            id={idPanel}
            role="dialog"
            aria-label={etiquetaAccesible}
            style={{
              position: 'fixed',
              left: posicion.left,
              width: posicion.width,
              top: posicion.top,
              bottom: posicion.bottom,
              zIndex: 80,
            }}
            onKeyDown={(evento) => {
              if (evento.key === 'ArrowLeft') {
                evento.preventDefault();
                moverFoco(-1);
              }
              if (evento.key === 'ArrowRight') {
                evento.preventDefault();
                moverFoco(1);
              }
              if (evento.key === 'ArrowUp') {
                evento.preventDefault();
                moverFoco(-7);
              }
              if (evento.key === 'ArrowDown') {
                evento.preventDefault();
                moverFoco(7);
              }
            }}
            className="rounded-2xl border border-border bg-surface p-3 shadow-[0_24px_70px_-24px_rgba(0,0,0,0.6)]"
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMesVisible((mes) => sumarMeses(mes, -1))}
                aria-label="Mes anterior"
                className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <IconoChevronIzquierda className="size-4" />
              </button>
              <p className="text-[12px] font-semibold text-foreground">
                {textoMes(mesVisible)}
              </p>
              <button
                type="button"
                onClick={() => setMesVisible((mes) => sumarMeses(mes, 1))}
                aria-label="Mes siguiente"
                className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <IconoChevronDerecha className="size-4" />
              </button>
            </div>

            <div className="mt-2 grid grid-cols-7 gap-1">
              {DIAS_SEMANA.map((dia) => (
                <span
                  key={dia}
                  className="flex h-7 items-center justify-center text-[9px] font-semibold uppercase tracking-[0.08em] text-subtle"
                >
                  {dia}
                </span>
              ))}
              {dias.map((fecha) => {
                const iso = isoDesdeFecha(fecha);
                const esMes = fecha.getUTCMonth() === mesVisible.getUTCMonth();
                const esSeleccionada = iso === valor;
                const esHoy = iso === hoy;
                return (
                  <button
                    key={iso}
                    ref={(elemento) => {
                      diasRef.current[iso] = elemento;
                    }}
                    type="button"
                    data-fecha={iso}
                    onClick={() => elegir(iso)}
                    aria-label={new Intl.DateTimeFormat('es-BO', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      timeZone: 'UTC',
                    }).format(fecha)}
                    aria-current={esHoy ? 'date' : undefined}
                    aria-selected={esSeleccionada}
                    className={cn(
                      'flex h-8 items-center justify-center rounded-lg text-[11px] tabular-nums outline-none transition-colors',
                      'text-foreground hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-ring',
                      !esMes && 'text-subtle/45 hover:text-muted',
                      esHoy && !esSeleccionada && 'border border-primary/35 text-primary',
                      esSeleccionada &&
                        'bg-primary font-semibold text-primary-foreground hover:bg-primary-hover',
                    )}
                  >
                    {fecha.getUTCDate()}
                  </button>
                );
              })}
            </div>

            <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
              <span className="text-[10px] text-subtle">Selecciona un día</span>
              <button
                type="button"
                onClick={() => elegir(hoy)}
                className="rounded-md px-2 py-1 text-[11px] font-medium text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Hoy
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
