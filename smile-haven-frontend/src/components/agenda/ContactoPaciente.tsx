import { useRef, useState } from 'react';

function normalizarNumero(celular: string): { visible: string; tel: string } {
  let digitos = celular.replace(/\D/g, '');
  if (digitos.startsWith('591') && digitos.length === 11) {
    digitos = digitos.slice(3);
  }
  if (digitos.length === 8) {
    return { visible: `+591 ${digitos}`, tel: `+591${digitos}` };
  }
  const tel = celular.trim().startsWith('+') ? `+${digitos}` : digitos;
  return { visible: tel, tel };
}

export function ContactoPaciente({
  celular,
  nombre,
}: {
  celular: string;
  nombre: string;
}) {
  const [mensaje, setMensaje] = useState('');
  const numeroRef = useRef<HTMLInputElement>(null);
  const { visible, tel } = normalizarNumero(celular);

  async function copiarNumero() {
    try {
      await navigator.clipboard.writeText(visible);
      setMensaje('Número copiado');
    } catch {
      numeroRef.current?.focus();
      numeroRef.current?.select();
      setMensaje('No se pudo copiar. El número está seleccionado para copiarlo a mano.');
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-[11px]">
      <input
        ref={numeroRef}
        aria-label={`Número de ${nombre}`}
        readOnly
        value={visible}
        className="w-[118px] border-0 bg-transparent p-0 font-medium tabular-nums text-muted outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring"
      />
      <a
        href={`tel:${tel}`}
        aria-label={`Llamar a ${nombre}`}
        className="rounded-md border border-border px-2 py-1 font-medium text-foreground hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Llamar
      </a>
      <button
        type="button"
        onClick={() => void copiarNumero()}
        aria-label={`Copiar número de ${nombre}`}
        className="rounded-md border border-border px-2 py-1 font-medium text-foreground hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Copiar número
      </button>
      <span className="sr-only" aria-live="polite" aria-atomic="true">{mensaje}</span>
    </div>
  );
}
