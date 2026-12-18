// Reglas compartidas del formulario de registro (cliente). El servidor es la fuente de verdad.

export const CELULAR_BOLIVIA_DIGITOS = 8;
export const CELULAR_BOLIVIA_REGEX = /^[67]\d{7}$/;

export const MENSAJES_CELULAR = {
  vacio: 'Escribe tu celular.',
  faltan: (n: number) => `Faltan ${n} dígito${n === 1 ? '' : 's'}.`,
  invalido: 'Escribe un celular válido: los celulares de Bolivia empiezan con 6 o 7.',
  ayuda: 'Celular de Bolivia: 8 dígitos que empiezan con 6 o 7, por ejemplo 71234567',
} as const;

const NOMBRE_REGEX = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]+$/;
const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y']);

export type CampoRegistro = 'nombre' | 'apellido' | 'celular' | 'correo' | 'contrasena' | 'confirmacion';

export function normalizarTextoNombre(valor: string): string {
  return valor.trim().replace(/\s+/g, ' ').normalize('NFC');
}

export function capitalizarNombreVisible(valor: string): string {
  const normalizado = normalizarTextoNombre(valor);
  if (!normalizado) return normalizado;
  const tieneMayus = /[A-ZÁÉÍÓÚÜÑ]/.test(normalizado);
  const tieneMinus = /[a-záéíóúüñ]/.test(normalizado);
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

export function normalizarCelularEntrada(valor: string): string {
  const digitos = valor.replace(/\D/g, '');
  // Acepta +591 / 591 pegado al inicio.
  if (digitos.length > CELULAR_BOLIVIA_DIGITOS && digitos.startsWith('591')) {
    return digitos.slice(3, 3 + CELULAR_BOLIVIA_DIGITOS);
  }
  return digitos.slice(0, CELULAR_BOLIVIA_DIGITOS);
}

export function normalizarCorreo(valor: string): string {
  return valor.trim().toLowerCase();
}

export function validarNombre(valor: string, campo: 'nombre' | 'apellido'): string | null {
  const v = normalizarTextoNombre(valor);
  const etiqueta = campo === 'nombre' ? 'nombre' : 'apellido';
  if (!v) return `Escribe tu ${etiqueta}.`;
  if (v.length < 2 || v.length > 60) return `Escribe tu ${etiqueta} (de 2 a 60 caracteres).`;
  if (!NOMBRE_REGEX.test(v)) return `Escribe tu ${etiqueta} usando solo letras.`;
  return null;
}

export function validarCelular(valor: string): string | null {
  const local = normalizarCelularEntrada(valor);
  if (!local) return MENSAJES_CELULAR.vacio;
  if (local.length < CELULAR_BOLIVIA_DIGITOS) {
    return MENSAJES_CELULAR.faltan(CELULAR_BOLIVIA_DIGITOS - local.length);
  }
  if (!CELULAR_BOLIVIA_REGEX.test(local)) return MENSAJES_CELULAR.invalido;
  return null;
}

export function validarCorreo(valor: string): string | null {
  const v = normalizarCorreo(valor);
  if (!v) return 'Escribe tu correo electrónico.';
  const ok = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[A-Za-z]{2,}$/.test(v);
  if (!ok) return 'Escribe un correo válido, por ejemplo nombre@correo.com';
  return null;
}

export interface RequisitoContrasena {
  codigo: string;
  etiqueta: string;
  cumple: boolean;
}

export function requisitosContrasena(valor: string): RequisitoContrasena[] {
  return [{ codigo: 'MIN_8', etiqueta: 'Al menos 8 caracteres', cumple: valor.length >= 8 }];
}

export function validarContrasena(valor: string): string | null {
  if (!valor) return 'Escribe una contraseña.';
  if (valor.length < 8) return 'Escribe una contraseña de al menos 8 caracteres.';
  return null;
}

export function validarConfirmacion(contrasena: string, confirmacion: string): string | null {
  if (!confirmacion) return 'Escribe la confirmación de la contraseña.';
  if (contrasena !== confirmacion) return 'Las contraseñas no coinciden.';
  return null;
}

export function nombreMostrado(nombre?: string | null): string {
  if (!nombre) return '';
  return capitalizarNombreVisible(nombre).trim().split(/\s+/)[0] ?? '';
}
