import { IconoDiente } from './icons';

interface Props {
  conTexto?: boolean;
}

export function Brand({ conTexto = true }: Props) {
  return (
    <div className="flex items-center gap-3">
      <span className="relative flex size-10 items-center justify-center rounded-xl border border-border bg-surface text-primary shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
        <IconoDiente className="size-[22px]" />
        <span className="absolute -right-0.5 -top-0.5 size-1.5 rounded-full bg-primary ring-2 ring-background" />
      </span>
      {conTexto && (
        <span className="flex flex-col leading-none">
          <span className="text-[15px] font-semibold tracking-[-0.02em] text-foreground">
            Smile Haven
          </span>
          <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.18em] text-subtle">
            Clínica dental
          </span>
        </span>
      )}
    </div>
  );
}
