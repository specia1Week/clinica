import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { IconoCerrar } from '../icons';
import { cn } from '../../lib/cn';

interface Props {
  titulo: string;
  descripcion?: string;
  onCerrar: () => void;
  children: ReactNode;
  footer?: ReactNode;
  ancho?: string;
}

export function Modal({
  titulo,
  descripcion,
  onCerrar,
  children,
  footer,
  ancho = 'max-w-3xl',
}: Props) {
  useEffect(() => {
    function alPresionar(evento: KeyboardEvent) {
      if (evento.key === 'Escape') onCerrar();
    }
    document.addEventListener('keydown', alPresionar);
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', alPresionar);
      document.body.style.overflow = overflowPrevio;
    };
  }, [onCerrar]);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Cerrar"
        onClick={onCerrar}
        className="absolute inset-0 cursor-default bg-black/55 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-titulo"
        className={cn(
          'relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-border bg-surface shadow-[0_30px_100px_-30px_rgba(0,0,0,0.65)] sm:rounded-2xl',
          ancho,
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
          <div>
            <h2
              id="modal-titulo"
              className="text-[16px] font-semibold tracking-[-0.02em] text-foreground"
            >
              {titulo}
            </h2>
            {descripcion && (
              <p className="mt-1 text-[12px] leading-relaxed text-muted">{descripcion}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <IconoCerrar className="size-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>

        {footer && (
          <footer className="border-t border-border bg-surface px-5 py-4 sm:px-6">
            {footer}
          </footer>
        )}
      </div>
    </div>,
    document.body,
  );
}
