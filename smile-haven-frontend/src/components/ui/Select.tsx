import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/cn';
import { IconoCheck, IconoChevronAbajo } from '../icons';

export interface OpcionSelect {
  valor: string;
  etiqueta: string;
}

interface Props {
  valor: string;
  onCambio: (valor: string) => void;
  opciones: OpcionSelect[];
  etiquetaAccesible: string;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

interface Posicion {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
}

export function Select({
  valor,
  onCambio,
  opciones,
  etiquetaAccesible,
  placeholder = 'Seleccionar',
  className,
  disabled = false,
}: Props) {
  const [abierto, setAbierto] = useState(false);
  const [posicion, setPosicion] = useState<Posicion | null>(null);
  const [indiceActivo, setIndiceActivo] = useState(0);
  const botonRef = useRef<HTMLButtonElement>(null);
  const listaRef = useRef<HTMLDivElement>(null);
  const opcionesRef = useRef<Array<HTMLButtonElement | null>>([]);
  const idLista = useId();

  const seleccionada = opciones.find((opcion) => opcion.valor === valor);

  function abrir() {
    if (disabled) return;
    const rect = botonRef.current?.getBoundingClientRect();
    if (!rect) return;

    const ancho = Math.min(Math.max(rect.width, 216), window.innerWidth - 24);
    const espacioAbajo = window.innerHeight - rect.bottom;
    const haciaArriba = espacioAbajo < 272;

    setPosicion({
      left: Math.max(12, Math.min(rect.left, window.innerWidth - ancho - 12)),
      width: ancho,
      ...(haciaArriba
        ? { bottom: window.innerHeight - rect.top + 4 }
        : { top: rect.bottom + 4 }),
    });
    setIndiceActivo(Math.max(0, opciones.findIndex((opcion) => opcion.valor === valor)));
    setAbierto(true);
  }

  function cerrar(enfocarBoton = false) {
    setAbierto(false);
    setPosicion(null);
    if (enfocarBoton) {
      window.requestAnimationFrame(() => botonRef.current?.focus());
    }
  }

  useEffect(() => {
    if (!abierto) return;

    function alPulsarFuera(evento: PointerEvent) {
      const objetivo = evento.target as Node;
      if (
        botonRef.current?.contains(objetivo) ||
        listaRef.current?.contains(objetivo)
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
      opcionesRef.current[indiceActivo]?.focus();
    });
    return () => window.cancelAnimationFrame(cuadro);
  }, [abierto, indiceActivo]);

  function alTeclearBoton(evento: ReactKeyboardEvent<HTMLButtonElement>) {
    if (
      evento.key === 'ArrowDown' ||
      evento.key === 'ArrowUp' ||
      evento.key === 'Enter' ||
      evento.key === ' '
    ) {
      evento.preventDefault();
      if (abierto) cerrar(true);
      else abrir();
    }
  }

  function alTeclearOpcion(
    evento: ReactKeyboardEvent<HTMLButtonElement>,
    indice: number,
  ) {
    if (evento.key === 'ArrowDown') {
      evento.preventDefault();
      setIndiceActivo(Math.min(opciones.length - 1, indice + 1));
      return;
    }
    if (evento.key === 'ArrowUp') {
      evento.preventDefault();
      setIndiceActivo(Math.max(0, indice - 1));
      return;
    }
    if (evento.key === 'Home') {
      evento.preventDefault();
      setIndiceActivo(0);
      return;
    }
    if (evento.key === 'End') {
      evento.preventDefault();
      setIndiceActivo(opciones.length - 1);
      return;
    }
    if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      const opcion = opciones[indice];
      if (!opcion) return;
      onCambio(opcion.valor);
      cerrar(true);
      return;
    }
    if (evento.key === 'Tab') {
      evento.preventDefault();
      cerrar(true);
    }
  }

  return (
    <div className={cn('relative min-w-0', className)}>
      <button
        ref={botonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={abierto ? idLista : undefined}
        aria-label={etiquetaAccesible}
        disabled={disabled}
        onClick={() => (abierto ? cerrar() : abrir())}
        onKeyDown={alTeclearBoton}
        className={cn(
          'flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-2.5 text-left text-[12px] text-foreground outline-none transition-colors',
          'hover:border-border-strong focus:border-primary/70 focus:ring-4 focus:ring-primary/10',
          'disabled:cursor-not-allowed disabled:opacity-60',
          abierto && 'border-primary/70 ring-4 ring-primary/10',
        )}
      >
        <span className={cn('truncate', !seleccionada && 'text-subtle')}>
          {seleccionada?.etiqueta ?? placeholder}
        </span>
        <IconoChevronAbajo
          className={cn(
            'size-3.5 shrink-0 text-subtle transition-transform',
            abierto && 'rotate-180',
          )}
        />
      </button>

      {abierto &&
        posicion &&
        createPortal(
          <div
            ref={listaRef}
            id={idLista}
            role="listbox"
            aria-label={etiquetaAccesible}
            style={{
              position: 'fixed',
              left: posicion.left,
              width: posicion.width,
              top: posicion.top,
              bottom: posicion.bottom,
              zIndex: 80,
            }}
            className="max-h-[264px] overflow-y-auto rounded-xl border border-border bg-surface p-1 shadow-[0_24px_70px_-24px_rgba(0,0,0,0.6)]"
          >
            {opciones.map((opcion, indice) => {
              const activa = opcion.valor === valor;
              return (
                <button
                  key={opcion.valor}
                  ref={(elemento) => {
                    opcionesRef.current[indice] = elemento;
                  }}
                  type="button"
                  role="option"
                  aria-selected={activa}
                  tabIndex={-1}
                  onClick={() => {
                    onCambio(opcion.valor);
                    cerrar(true);
                  }}
                  onKeyDown={(evento) => alTeclearOpcion(evento, indice)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] outline-none transition-colors',
                    'text-foreground hover:bg-surface-2 focus:bg-surface-2',
                    activa && 'bg-primary/10 text-primary',
                  )}
                >
                  <span className="truncate">{opcion.etiqueta}</span>
                  {activa && <IconoCheck className="size-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
}
