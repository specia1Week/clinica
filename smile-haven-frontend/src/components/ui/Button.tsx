import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

type Variante = 'primario' | 'secundario' | 'fantasma' | 'peligro';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  cargando?: boolean;
}

const BASE =
  'inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold outline-none transition-[background-color,border-color,color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-55';

const VARIANTES: Record<Variante, string> = {
  primario:
    'bg-primary text-primary-foreground shadow-[0_10px_30px_-14px_var(--primary)] hover:bg-primary-hover active:translate-y-px',
  secundario:
    'border border-border bg-surface text-foreground hover:border-border-strong hover:bg-surface-2 active:translate-y-px',
  fantasma: 'text-muted hover:bg-surface-2 hover:text-foreground',
  peligro:
    'bg-danger text-white shadow-[0_10px_30px_-14px_var(--danger)] hover:opacity-90 active:translate-y-px',
};

export function Button({
  variante = 'primario',
  cargando = false,
  className,
  children,
  disabled,
  ...props
}: Props) {
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || cargando}
      className={cn(BASE, VARIANTES[variante], className)}
    >
      {cargando && (
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent opacity-80"
        />
      )}
      {children}
    </button>
  );
}
