import type { ReactNode } from 'react';
import { IconoAlerta } from '../icons';

export function Alert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl border border-danger-border bg-danger-bg px-3.5 py-3 text-[13px] leading-relaxed text-danger"
    >
      <IconoAlerta className="mt-0.5 size-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
