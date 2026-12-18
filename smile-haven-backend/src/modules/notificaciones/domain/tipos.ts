export const ESTADOS_NOTIFICACION = ['pendiente', 'enviada', 'fallida'] as const;
export type EstadoNotificacion = (typeof ESTADOS_NOTIFICACION)[number];

export const MAX_INTENTOS_NOTIFICACION = 5;
// Esperas antes del intento 2,3,4,5 (ms). El intento 1 es inmediato.
export const BACKOFF_MS_NOTIFICACION = [60_000, 5 * 60_000, 15 * 60_000, 60 * 60_000] as const;

export function esErrorPermanente(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return (error as Error & { permanente?: boolean }).permanente === true;
}

export class ErrorNotificacionPermanente extends Error {
  readonly permanente = true;
  constructor(message: string) {
    super(message);
    this.name = 'ErrorNotificacionPermanente';
  }
}

export function limpiarErrorNotificacion(error: unknown): string {
  if (error instanceof ErrorNotificacionPermanente) return error.message;
  if (error instanceof Error) {
    // Texto propio, nunca respuesta cruda del proveedor.
    const msg = error.message.toLowerCase();
    if (msg.includes('timeout') || msg.includes('aborted')) return 'Tiempo de espera agotado al enviar el mensaje.';
    if (msg.includes('fetch') || msg.includes('network') || msg.includes('econn') || msg.includes('socket'))
      return 'No se pudo conectar con el servicio de mensajería.';
    if (msg.includes('configur')) return 'El servicio de mensajería no está configurado.';
    return 'No se pudo enviar el mensaje.';
  }
  return 'No se pudo enviar el mensaje.';
}

export function proximoIntentoTrasFallo(intentos: number, ahora: Date): { estado: 'pendiente' | 'fallida'; proximoIntentoEn: Date | null } {
  // intentos = cantidad total de intentos ya realizados (incluye el que acaba de fallar)
  if (intentos >= MAX_INTENTOS_NOTIFICACION) return { estado: 'fallida', proximoIntentoEn: null };
  const espera = BACKOFF_MS_NOTIFICACION[intentos - 1] ?? BACKOFF_MS_NOTIFICACION[BACKOFF_MS_NOTIFICACION.length - 1] ?? 60_000;
  return { estado: 'pendiente', proximoIntentoEn: new Date(ahora.getTime() + espera) };
}
