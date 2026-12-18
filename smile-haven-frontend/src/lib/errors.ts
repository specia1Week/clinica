import type { DetalleValidacion } from '../auth/tipos';
import { ApiError } from './api';

export function mensajeDeError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Ocurrió un error inesperado. Inténtalo de nuevo.';
  }

  switch (error.codigo) {
    case 'SIN_CONEXION':
      return 'No pudimos conectar con la API. Enciéndela con `npm run dev:api` en el backend.';
    case 'CREDENCIALES_INVALIDAS':
      return 'El correo o la contraseña no son correctos.';
    case 'DEMASIADOS_INTENTOS':
      return 'Demasiados intentos fallidos. Espera un minuto antes de volver a intentar.';
    case 'NO_AUTENTICADO':
    case 'SESION_REVOCADA':
      return 'Tu sesión ya no es válida. Vuelve a iniciar sesión.';
    case 'CORREO_YA_REGISTRADO':
      return 'Ese correo ya tiene una cuenta. Inicia sesión o usa otro correo.';
    case 'HORARIO_NO_DISPONIBLE':
      return 'Ese horario acaba de ocuparse. Elige otro cupo.';
    case 'LIMITE_CITAS_ACTIVAS':
      return 'Ya tienes el máximo de 2 citas activas futuras.';
    case 'AJUSTE_EN_CONFLICTO':
      return 'El cambio se cruza con otra cita del profesional.';
    case 'CONFLICTO_ESTADO':
      return 'La cita cambió de estado. Actualiza la agenda y vuelve a intentar.';
    case 'ANTICIPACION_INSUFICIENTE':
      return 'La reserva o cancelación requiere al menos 12 horas de anticipación.';
    case 'TRATAMIENTO_NOMBRE_DUPLICADO':
      return 'Ya existe un tratamiento activo con ese nombre.';
    case 'DURACION_INVALIDA':
      return 'La duración debe ser un múltiplo de 15 minutos entre 15 y 240.';
    case 'SIN_PERMISO':
      return 'No tienes permiso para realizar esta acción.';
    case 'IDEMPOTENCY_KEY_CONFLICT':
      return 'La solicitud se repitió con datos distintos. Vuelve a intentar.';
    case 'FECHA_INVALIDA':
      return 'La fecha no es válida.';
    default:
      return error.message;
  }
}

export interface ErroresDeCampos {
  nombre?: string;
  apellido?: string;
  celular?: string;
  correo?: string;
  contrasena?: string;
}

/** Extrae los mensajes por campo que devuelve el backend en VALIDACION_FALLIDA. */
export function erroresDeCampos(error: unknown): ErroresDeCampos | null {
  if (
    !(error instanceof ApiError) ||
    error.codigo !== 'VALIDACION_FALLIDA' ||
    !Array.isArray(error.detalles)
  ) {
    return null;
  }

  const campos: ErroresDeCampos = {};
  for (const detalle of error.detalles) {
    const dato = detalle as DetalleValidacion | null;
    if (!dato || typeof dato.campo !== 'string' || typeof dato.mensaje !== 'string') {
      continue;
    }
    if (
      dato.campo === 'nombre' ||
      dato.campo === 'apellido' ||
      dato.campo === 'celular' ||
      dato.campo === 'correo' ||
      dato.campo === 'contrasena'
    ) {
      campos[dato.campo] = dato.mensaje;
    }
  }

  return campos.nombre || campos.apellido || campos.celular || campos.correo || campos.contrasena
    ? campos
    : null;
}
