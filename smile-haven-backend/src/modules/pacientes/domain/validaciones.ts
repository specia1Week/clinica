import { z } from 'zod';

// Una sola constante para la regla del celular (formato Bolivia).
export const CELULAR_BOLIVIA_DIGITOS = 8;
export const CELULAR_BOLIVIA_REGEX = /^[67]\d{7}$/;
export const CELULAR_E164_BOLIVIA_REGEX = /^\+591[67]\d{7}$/;

export const MENSAJES_CELULAR = {
  vacio: 'Escribe tu celular.',
  faltan: (n: number) => `Faltan ${n} dígito${n === 1 ? '' : 's'}.`,
  invalido: 'Escribe un celular válido: los celulares de Bolivia empiezan con 6 o 7.',
  ayuda: 'Celular de Bolivia: 8 dígitos que empiezan con 6 o 7, por ejemplo 71234567',
} as const;

const NOMBRE_REGEX = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]+$/;
const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y']);

export type CampoRegistro = 'nombre' | 'apellido' | 'celular' | 'correo' | 'contrasena';

export interface ErrorCampo {
  campo: CampoRegistro;
  codigo: string;
  mensaje: string;
}

export function normalizarTextoNombre(valor: string): string {
  return valor.trim().replace(/\s+/g, ' ').normalize('NFC');
}

export function capitalizarNombreVisible(valor: string): string {
  const normalizado = normalizarTextoNombre(valor);
  if (!normalizado) return normalizado;
  const tieneMayus = /[A-ZÁÉÍÓÚÜÑ]/.test(normalizado);
  const tieneMinus = /[a-záéíóúüñ]/.test(normalizado);
  // Si viene todo en minúsculas o todo en mayúsculas, aplica mayúscula inicial por palabra.
  if (tieneMayus && tieneMinus) return normalizado;
  return normalizado
    .toLocaleLowerCase('es')
    .split(' ')
    .map((palabra, indice) => {
      if (indice > 0 && PARTICULAS.has(palabra)) return palabra;
      return palabra.charAt(0).toLocaleUpperCase('es') + palabra.slice(1);
    })
    .join(' ');
}

export function nombreCompleto(nombre: string, apellido: string): string {
  return [normalizarTextoNombre(nombre), normalizarTextoNombre(apellido)].filter(Boolean).join(' ').trim();
}

export function claveBusquedaNombre(...partes: Array<string | null | undefined>): string {
  return partes
    .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
    .join(' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .trim()
    .replace(/\s+/g, ' ');
}

export function normalizarCelularEntrada(valor: string): string {
  const digitos = valor.replace(/\D/g, '');
  // Acepta +591 / 591 pegado al inicio (11 dígitos: 591 + 8 locales).
  if (digitos.length > CELULAR_BOLIVIA_DIGITOS && digitos.startsWith('591')) {
    return digitos.slice(3, 3 + CELULAR_BOLIVIA_DIGITOS);
  }
  return digitos.slice(0, CELULAR_BOLIVIA_DIGITOS);
}

export function normalizarCelularE164(valor: string): string {
  const local = normalizarCelularEntrada(valor);
  if (CELULAR_BOLIVIA_REGEX.test(local)) return `+591${local}`;
  const limpio = valor.trim();
  if (CELULAR_E164_BOLIVIA_REGEX.test(limpio)) return limpio;
  return `+591${local}`;
}

export function validarNombre(valor: string, campo: 'nombre' | 'apellido'): ErrorCampo | null {
  const v = normalizarTextoNombre(valor);
  const etiqueta = campo === 'nombre' ? 'nombre' : 'apellido';
  if (!v) return { campo, codigo: 'REQUERIDO', mensaje: `Escribe tu ${etiqueta}.` };
  if (v.length < 2 || v.length > 60) return { campo, codigo: 'LONGITUD', mensaje: `Escribe tu ${etiqueta} (de 2 a 60 caracteres).` };
  if (!NOMBRE_REGEX.test(v)) return { campo, codigo: 'FORMATO', mensaje: `Escribe tu ${etiqueta} usando solo letras.` };
  return null;
}

export function validarCelular(valor: string): ErrorCampo | null {
  const local = normalizarCelularEntrada(valor);
  if (!local) return { campo: 'celular', codigo: 'REQUERIDO', mensaje: MENSAJES_CELULAR.vacio };
  if (local.length < CELULAR_BOLIVIA_DIGITOS) {
    return { campo: 'celular', codigo: 'INCOMPLETO', mensaje: MENSAJES_CELULAR.faltan(CELULAR_BOLIVIA_DIGITOS - local.length) };
  }
  if (!CELULAR_BOLIVIA_REGEX.test(local)) {
    return { campo: 'celular', codigo: 'FORMATO', mensaje: MENSAJES_CELULAR.invalido };
  }
  return null;
}

/** Escapa % y _ del texto del usuario para que no actúen como comodines en ILIKE. */
export function escaparPatronLike(valor: string): string {
  return valor.replace(/[%_]/g, '\\$&');
}

export function normalizarCorreo(valor: string): string {
  return valor.trim().toLowerCase();
}

export function validarCorreo(valor: string): ErrorCampo | null {
  const v = normalizarCorreo(valor);
  if (!v) return { campo: 'correo', codigo: 'REQUERIDO', mensaje: 'Escribe tu correo electrónico.' };
  // Rechaza punto justo después de @, sin dominio, o sin extensión de 2+ letras.
  const ok = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[A-Za-z]{2,}$/.test(v);
  if (!ok) return { campo: 'correo', codigo: 'FORMATO', mensaje: 'Escribe un correo válido, por ejemplo nombre@correo.com' };
  return null;
}

export interface RequisitoContrasena {
  codigo: string;
  etiqueta: string;
  cumple: boolean;
}

export function requisitosContrasena(valor: string): RequisitoContrasena[] {
  return [
    { codigo: 'MIN_8', etiqueta: 'Al menos 8 caracteres', cumple: valor.length >= 8 },
  ];
}

export function validarContrasena(valor: string): ErrorCampo | null {
  if (!valor) return { campo: 'contrasena', codigo: 'REQUERIDO', mensaje: 'Escribe una contraseña.' };
  if (valor.length < 8) return { campo: 'contrasena', codigo: 'MIN_8', mensaje: 'Escribe una contraseña de al menos 8 caracteres.' };
  return null;
}

export const esquemaNombre = z
  .string()
  .transform(normalizarTextoNombre)
  .superRefine((v, ctx) => {
    const err = validarNombre(v, 'nombre');
    if (err) ctx.addIssue({ code: 'custom', message: err.mensaje, params: { codigo: err.codigo, campo: 'nombre' } });
  });

export const esquemaApellido = z
  .string()
  .transform(normalizarTextoNombre)
  .superRefine((v, ctx) => {
    const err = validarNombre(v, 'apellido');
    if (err) ctx.addIssue({ code: 'custom', message: err.mensaje, params: { codigo: err.codigo, campo: 'apellido' } });
  });

// Para compatibilidad de pacientes existentes (apellido puede estar vacío en DB), NO usar para registro nuevo.
export const esquemaApellidoOpcional = z
  .string()
  .transform((v) => normalizarTextoNombre(v ?? ''))
  .superRefine((v, ctx) => {
    if (!v) return; // vacío permitido (legado)
    const err = validarNombre(v, 'apellido');
    if (err) ctx.addIssue({ code: 'custom', message: err.mensaje, params: { codigo: err.codigo, campo: 'apellido' } });
  });

export const esquemaCelularBoliviano = z
  .string()
  .transform((v) => normalizarCelularE164(v))
  .superRefine((v, ctx) => {
    // v viene como +591XXXXXXXX
    const local = v.startsWith('+591') ? v.slice(4) : v;
    const err = validarCelular(local);
    if (err) ctx.addIssue({ code: 'custom', message: err.mensaje, params: { codigo: err.codigo, campo: 'celular' } });
  });

export const esquemaCorreo = z
  .string()
  .transform(normalizarCorreo)
  .superRefine((v, ctx) => {
    const err = validarCorreo(v);
    if (err) ctx.addIssue({ code: 'custom', message: err.mensaje, params: { codigo: err.codigo, campo: 'correo' } });
  });

export const esquemaContrasena = z
  .string()
  .superRefine((v, ctx) => {
    const err = validarContrasena(v);
    if (err) ctx.addIssue({ code: 'custom', message: err.mensaje, params: { codigo: err.codigo, campo: 'contrasena' } });
  });

export interface PerfilPaciente {
  id: string;
  nombre: string;
  apellido: string;
  nombreCompleto: string;
  celular: string;
  creadoEn: Date;
}
