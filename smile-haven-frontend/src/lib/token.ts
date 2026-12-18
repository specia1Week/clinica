import type { Sesion } from '../auth/tipos';

/**
 * El access token vive solo en memoria. La cookie de refresco es HttpOnly y la
 * maneja el backend; nunca guardamos credenciales en localStorage.
 */
let tokenActual: string | null = null;
let escuchaSesion: ((sesion: Sesion) => void) | null = null;

export function obtenerToken(): string | null {
  return tokenActual;
}

export function guardarToken(token: string | null): void {
  tokenActual = token;
}

export function registrarEscuchaSesion(escucha: ((sesion: Sesion) => void) | null): void {
  escuchaSesion = escucha;
}

export function notificarSesion(sesion: Sesion): void {
  tokenActual = sesion.accessToken;
  escuchaSesion?.(sesion);
}
