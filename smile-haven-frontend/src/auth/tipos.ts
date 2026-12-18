export type RolUsuario = 'paciente' | 'recepcion' | 'profesional' | 'admin';

export interface Paciente {
  id: string;
  nombre: string;
  apellido: string;
  nombreCompleto: string;
  celular: string;
}

export interface Usuario {
  id: string;
  correo: string;
  rol: RolUsuario;
  pacienteId: string | null;
  paciente?: Paciente;
}

export interface Sesion {
  accessToken: string;
  expiresIn: number;
  usuario: Usuario;
}

export interface DetalleValidacion {
  campo?: unknown;
  mensaje?: unknown;
}

export const ETIQUETAS_ROL: Record<RolUsuario, string> = {
  paciente: 'Paciente',
  recepcion: 'Recepción',
  profesional: 'Profesional',
  admin: 'Administración',
};
