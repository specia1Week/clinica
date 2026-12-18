import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  id: string;
  etiqueta: string;
  icono?: ReactNode;
  prefijo?: string;
  accion?: ReactNode;
  error?: string;
  ayuda?: ReactNode;
  pie?: ReactNode;
}

export const Field = forwardRef<HTMLInputElement, Props>(function Field(
  { id, etiqueta, icono, prefijo, accion, error, ayuda, pie, className, ...props },
  ref,
) {
  const idError = `${id}-error`;
  const idAyuda = `${id}-ayuda`;
  const ids: string[] = [];
  if (error) ids.push(idError);
  if (ayuda) ids.push(idAyuda);
  const descritoPor = ids.length > 0 ? ids.join(' ') : undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[12.5px] font-medium text-foreground/85">
        {etiqueta}
      </label>
      <div className="relative">
        {prefijo ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 flex items-center border-r border-border px-3 text-[13px] font-medium text-muted"
          >
            {prefijo}
          </span>
        ) : (
          icono && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 flex w-10 items-center justify-center text-subtle"
            >
              {icono}
            </span>
          )
        )}
        <input
          ref={ref}
          id={id}
          aria-invalid={!!error}
          aria-describedby={descritoPor}
          className={cn(
            'h-11 w-full rounded-xl border border-border bg-surface text-[13.5px] text-foreground outline-none transition-[border-color,box-shadow,background-color] duration-150',
            'placeholder:text-subtle/80',
            'hover:border-border-strong',
            'focus:border-primary/70 focus:ring-4 focus:ring-primary/10',
            'disabled:cursor-not-allowed disabled:opacity-60',
            prefijo ? 'pl-[4.35rem]' : icono ? 'pl-10' : 'pl-3.5',
            accion ? 'pr-11' : 'pr-3.5',
            error && 'border-danger/60 focus:border-danger focus:ring-danger/10',
            className,
          )}
          {...props}
        />
        {accion && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2.5">{accion}</div>
        )}
      </div>
      <div className="min-h-[1.1rem]">
        {error ? (
          <p id={idError} role="status" aria-live="polite" aria-atomic="true" className="text-[11.5px] font-medium text-danger">
            {error}
          </p>
        ) : null}
        {!error && ayuda ? (
          <p id={idAyuda} className="text-[11.5px] text-subtle">
            {ayuda}
          </p>
        ) : null}
      </div>
      {pie}
    </div>
  );
});
