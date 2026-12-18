import { errores } from '../../../shared/errors/app-error.js';

interface VentanaIntentos {
  fallos: number;
  resetEnMs: number;
}

const VENTANA_MS = 15 * 60 * 1000;
const MAX_FALLOS_CORREO_IP = 5;
const MAX_FALLOS_IP = 25;

const porCorreoIp = new Map<string, VentanaIntentos>();
const porIp = new Map<string, VentanaIntentos>();

function leerVigente(mapa: Map<string, VentanaIntentos>, clave: string, ahoraMs: number): number {
  const entrada = mapa.get(clave);
  if (!entrada) return 0;
  if (entrada.resetEnMs <= ahoraMs) {
    mapa.delete(clave);
    return 0;
  }
  return entrada.fallos;
}

function incrementar(mapa: Map<string, VentanaIntentos>, clave: string, ahoraMs: number): void {
  const actual = mapa.get(clave);
  if (!actual || actual.resetEnMs <= ahoraMs) {
    mapa.set(clave, { fallos: 1, resetEnMs: ahoraMs + VENTANA_MS });
    return;
  }
  actual.fallos += 1;
}

export function asegurarDentroDeLimiteLogin(correoNormalizado: string, ip: string): void {
  const ahoraMs = Date.now();
  const claveCorreoIp = `${correoNormalizado}|${ip}`;
  if (
    leerVigente(porCorreoIp, claveCorreoIp, ahoraMs) >= MAX_FALLOS_CORREO_IP ||
    leerVigente(porIp, ip, ahoraMs) >= MAX_FALLOS_IP
  ) {
    throw errores.demasiadosIntentos('Demasiados intentos fallidos. Intenta de nuevo en unos minutos');
  }
}

export function registrarFalloLogin(correoNormalizado: string, ip: string): void {
  const ahoraMs = Date.now();
  incrementar(porCorreoIp, `${correoNormalizado}|${ip}`, ahoraMs);
  incrementar(porIp, ip, ahoraMs);
}

export function limpiarIntentosLogin(correoNormalizado: string, ip: string): void {
  porCorreoIp.delete(`${correoNormalizado}|${ip}`);
}
