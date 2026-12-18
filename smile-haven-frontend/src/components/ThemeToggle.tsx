import { useState } from 'react';
import { IconoLuna, IconoSol } from './icons';

const CLAVE = 'shd-tema';

function aplicadoOscuro(): boolean {
  return document.documentElement.classList.contains('dark');
}

export function ThemeToggle() {
  const [oscuro, setOscuro] = useState(aplicadoOscuro);

  function alternar() {
    const siguiente = !oscuro;
    setOscuro(siguiente);
    document.documentElement.classList.toggle('dark', siguiente);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', siguiente ? '#080a09' : '#f4f6f5');
    try {
      localStorage.setItem(CLAVE, siguiente ? 'oscuro' : 'claro');
    } catch {
      // Almacenamiento no disponible (modo privado): el tema dura la sesión.
    }
  }

  const etiqueta = oscuro ? 'Cambiar al tema claro' : 'Cambiar al tema oscuro';

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={etiqueta}
      title={etiqueta}
      className="flex size-9 items-center justify-center rounded-full border border-border bg-surface/70 text-muted backdrop-blur transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
    >
      {oscuro ? <IconoSol className="size-4" /> : <IconoLuna className="size-4" />}
    </button>
  );
}
