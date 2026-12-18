import { useState } from 'react';

function numeroBolivia(celular: string): string {
  const digitos = celular.replace(/\D/g, '');
  if (digitos.startsWith('591') && digitos.length === 11) return `+${digitos}`;
  if (digitos.length === 8) return `+591${digitos}`;
  return celular.startsWith('+') ? celular : `+${digitos}`;
}

export function ContactoPaciente({ celular }: { celular: string }) {
  const [copiado, setCopiado] = useState(false);
  const numero = numeroBolivia(celular);

  async function copiarNumero() {
    try {
      await navigator.clipboard.writeText(numero);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 1600);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-[11px]">
      <span className="font-medium tabular-nums text-muted">{numero}</span>
      <a
        href={`tel:${numero}`}
        className="rounded-md border border-border px-2 py-1 font-medium text-foreground hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Llamar
      </a>
      <button
        type="button"
        onClick={() => void copiarNumero()}
        className="rounded-md border border-border px-2 py-1 font-medium text-foreground hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {copiado ? 'Copiado' : 'Copiar número'}
      </button>
    </div>
  );
}
