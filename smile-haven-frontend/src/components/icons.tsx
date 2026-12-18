import type { ReactNode, SVGProps } from 'react';

type Props = SVGProps<SVGSVGElement>;

function Icono({ children, ...props }: Props & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function IconoDiente(props: Props) {
  return (
    <Icono {...props}>
      <path d="M12 5.2c-1.5-1.3-3.1-1.7-4.4-1.1C5.9 4.7 5 6.5 5 8.7c0 1.6.4 3 .9 4.4.4 1.1.7 2.3.9 3.7.2 1.4.5 2.5 1.4 2.5.8 0 1.2-.9 1.5-2.3.3-1.4.6-2.3 2.3-2.3s2 .9 2.3 2.3c.3 1.4.7 2.3 1.5 2.3.9 0 1.2-1.1 1.4-2.5.2-1.4.5-2.6.9-3.7.5-1.4.9-2.8.9-4.4 0-2.2-.9-4-2.6-4.6-1.3-.6-2.9-.2-4.4 1.1Z" />
    </Icono>
  );
}

export function IconoSobre(props: Props) {
  return (
    <Icono {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </Icono>
  );
}

export function IconoCandado(props: Props) {
  return (
    <Icono {...props}>
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </Icono>
  );
}

export function IconoOjo(props: Props) {
  return (
    <Icono {...props}>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </Icono>
  );
}

export function IconoOjoCerrado(props: Props) {
  return (
    <Icono {...props}>
      <path d="m3 3 18 18" />
      <path d="M10.6 6.2A10.9 10.9 0 0 1 12 6c6.5 0 10 6 10 6a18 18 0 0 1-3.2 3.8" />
      <path d="M6.3 6.3A18.4 18.4 0 0 0 2 12s3.5 6 10 6a10.6 10.6 0 0 0 5.7-1.7" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </Icono>
  );
}

export function IconoFlechaDerecha(props: Props) {
  return (
    <Icono {...props}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </Icono>
  );
}

export function IconoCalendario(props: Props) {
  return (
    <Icono {...props}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3 11h18" />
      <path d="m9.5 16 1.8 1.8L15 14" />
    </Icono>
  );
}

export function IconoChat(props: Props) {
  return (
    <Icono {...props}>
      <path d="M21 12a8.5 8.5 0 0 1-12.4 7.5L4 21l1.5-4.6A8.5 8.5 0 1 1 21 12Z" />
    </Icono>
  );
}

export function IconoEscudo(props: Props) {
  return (
    <Icono {...props}>
      <path d="M12 3 5 6v5c0 4.5 3 8.2 7 10 4-1.8 7-5.5 7-10V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </Icono>
  );
}

export function IconoSol(props: Props) {
  return (
    <Icono {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </Icono>
  );
}

export function IconoLuna(props: Props) {
  return (
    <Icono {...props}>
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />
    </Icono>
  );
}

export function IconoSalir(props: Props) {
  return (
    <Icono {...props}>
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <path d="m10 17 5-5-5-5" />
      <path d="M15 12H3" />
    </Icono>
  );
}

export function IconoAlerta(props: Props) {
  return (
    <Icono {...props}>
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </Icono>
  );
}

export function IconoChevronAbajo(props: Props) {
  return (
    <Icono {...props}>
      <path d="m6 9 6 6 6-6" />
    </Icono>
  );
}

export function IconoReloj(props: Props) {
  return (
    <Icono {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Icono>
  );
}

export function IconoUsuarios(props: Props) {
  return (
    <Icono {...props}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.9" />
      <path d="M16 3.1a4 4 0 0 1 0 7.8" />
    </Icono>
  );
}

export function IconoTarjeta(props: Props) {
  return (
    <Icono {...props}>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M2 10h20" />
      <path d="M6 15h4" />
    </Icono>
  );
}

export function IconoGrafico(props: Props) {
  return (
    <Icono {...props}>
      <path d="M3 3v18h18" />
      <path d="M7 15v3M12 10v8M17 6v12" />
    </Icono>
  );
}

export function IconoAjustes(props: Props) {
  return (
    <Icono {...props}>
      <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3" />
      <path d="M1 14h6M9 8h6M17 16h6" />
    </Icono>
  );
}

export function IconoUsuario(props: Props) {
  return (
    <Icono {...props}>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 21a7 7 0 0 1 14 0" />
    </Icono>
  );
}

export function IconoMas(props: Props) {
  return (
    <Icono {...props}>
      <path d="M12 5v14M5 12h14" />
    </Icono>
  );
}

export function IconoBuscar(props: Props) {
  return (
    <Icono {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </Icono>
  );
}

export function IconoCerrar(props: Props) {
  return (
    <Icono {...props}>
      <path d="m6 6 12 12M18 6 6 18" />
    </Icono>
  );
}

export function IconoChevronIzquierda(props: Props) {
  return (
    <Icono {...props}>
      <path d="m15 18-6-6 6-6" />
    </Icono>
  );
}

export function IconoChevronDerecha(props: Props) {
  return (
    <Icono {...props}>
      <path d="m9 18 6-6-6-6" />
    </Icono>
  );
}

export function IconoCheck(props: Props) {
  return (
    <Icono {...props}>
      <path d="m5 12 4.5 4.5L19 7" />
    </Icono>
  );
}

export function IconoLista(props: Props) {
  return (
    <Icono {...props}>
      <path d="M8 6h13M8 12h13M8 18h13" />
      <path d="M3 6h.01M3 12h.01M3 18h.01" />
    </Icono>
  );
}

export function IconoColumnas(props: Props) {
  return (
    <Icono {...props}>
      <rect x="3" y="4" width="7" height="16" rx="1.5" />
      <rect x="14" y="4" width="7" height="16" rx="1.5" />
    </Icono>
  );
}

export function IconoRefrescar(props: Props) {
  return (
    <Icono {...props}>
      <path d="M20 7v5h-5" />
      <path d="M4 17v-5h5" />
      <path d="M6.1 9a7 7 0 0 1 11.2-2L20 10" />
      <path d="M17.9 15a7 7 0 0 1-11.2 2L4 14" />
    </Icono>
  );
}

export function IconoBorrar(props: Props) {
  return (
    <Icono {...props}>
      <path d="m4 7 16 0M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7M6.5 7l.8 12.2a1.5 1.5 0 0 0 1.5 1.3h6.4a1.5 1.5 0 0 0 1.5-1.3L17.5 7" />
      <path d="M10 11v5M14 11v5" />
    </Icono>
  );
}

export function IconoTelefono(props: Props) {
  return (
    <Icono {...props}>
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" />
    </Icono>
  );
}
