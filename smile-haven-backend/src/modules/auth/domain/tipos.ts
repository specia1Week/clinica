export const ROLES_USUARIO = ['paciente', 'recepcion', 'profesional', 'admin'] as const;
export type RolUsuario = (typeof ROLES_USUARIO)[number];

export const ROLES_PERSONAL = ['recepcion', 'profesional', 'admin'] as const;
export type RolPersonal = (typeof ROLES_PERSONAL)[number];

export const NOMBRE_COOKIE_REFRESCO = 'shd_refresh';

export interface ActorAutenticado {
  cuentaId: string;
  rol: RolUsuario;
  jti: string;
}

export function esRolValido(valor: unknown): valor is RolUsuario {
  return typeof valor === 'string' && (ROLES_USUARIO as readonly string[]).includes(valor);
}

export function normalizarCorreo(correo: string): string {
  return correo.trim().toLowerCase();
}
