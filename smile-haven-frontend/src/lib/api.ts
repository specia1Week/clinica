import type { Sesion } from '../auth/tipos';
import type {
  AgendaDia,
  CitaDetalle,
  DisponibilidadDia,
  PacienteResumen,
  Profesional,
  ReporteResumen,
  Tratamiento,
} from './agenda';
import { guardarToken, notificarSesion, obtenerToken } from './token';

const BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/+$/, '');

/** Error con el sobre estable de la API: { codigo, mensaje, detalles, traceId }. */
export class ApiError extends Error {
  readonly estado: number;
  readonly codigo: string;
  readonly detalles?: unknown;

  constructor(estado: number, codigo: string, mensaje: string, detalles?: unknown) {
    super(mensaje);
    this.name = 'ApiError';
    this.estado = estado;
    this.codigo = codigo;
    this.detalles = detalles;
  }
}

interface CuerpoError {
  codigo?: unknown;
  mensaje?: unknown;
  detalles?: unknown;
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null;
}

async function solicitar<T>(
  ruta: string,
  init?: RequestInit,
  permitirRefresco = true,
): Promise<T> {
  const headers = new Headers(init?.headers);
  const token = obtenerToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let respuesta: Response;
  try {
    respuesta = await fetch(`${BASE}${ruta}`, {
      credentials: 'include',
      ...init,
      headers,
    });
  } catch {
    throw new ApiError(
      0,
      'SIN_CONEXION',
      'No pudimos conectar con el servidor. Verifica que la API esté encendida.',
    );
  }

  const texto = await respuesta.text();
  let cuerpo: unknown = null;
  if (texto.length > 0) {
    try {
      cuerpo = JSON.parse(texto);
    } catch {
      cuerpo = null;
    }
  }

  if (!respuesta.ok) {
    const datos: CuerpoError = esObjeto(cuerpo) ? cuerpo : {};
    const codigo = typeof datos.codigo === 'string' ? datos.codigo : 'ERROR_DESCONOCIDO';
    const mensaje =
      typeof datos.mensaje === 'string' ? datos.mensaje : 'Ocurrió un error inesperado.';

    if (
      permitirRefresco &&
      respuesta.status === 401 &&
      (codigo === 'TOKEN_VENCIDO' || codigo === 'NO_AUTENTICADO')
    ) {
      try {
        const sesion = await refrescarSesion();
        if (sesion) {
          return solicitar<T>(ruta, init, false);
        }
      } catch {
        // Si el refresco falla, devolvemos el 401 original.
      }
    }

    throw new ApiError(respuesta.status, codigo, mensaje, datos.detalles);
  }

  return cuerpo as T;
}

export function iniciarSesion(correo: string, contrasena: string): Promise<Sesion> {
  return solicitar<Sesion>('/auth/sesiones', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo, contrasena }),
  }).then((sesion) => {
    guardarToken(sesion.accessToken);
    return sesion;
  });
}

export interface DatosRegistroPaciente {
  nombre: string;
  apellido: string;
  celular: string;
  correo: string;
  contrasena: string;
}

export function registrarPaciente(datos: DatosRegistroPaciente): Promise<Sesion> {
  return solicitar<Sesion>('/auth/registro', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
  }).then((sesion) => {
    guardarToken(sesion.accessToken);
    return sesion;
  });
}

/*
 * El backend rota el refresh token en cada uso y revoca la familia si detecta
 * reutilización. Por eso nunca deben salir dos refrescos en paralelo: la
 * promesa en vuelo se comparte (también cubre el doble efecto de StrictMode).
 */
let refrescoEnVuelo: Promise<Sesion | null> | null = null;

export function refrescarSesion(): Promise<Sesion | null> {
  if (!refrescoEnVuelo) {
    refrescoEnVuelo = pedirRefresco().finally(() => {
      refrescoEnVuelo = null;
    });
  }
  return refrescoEnVuelo;
}

async function pedirRefresco(): Promise<Sesion | null> {
  try {
    const sesion = await solicitar<Sesion>(
      '/auth/refresco',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: '{}',
      },
      false,
    );
    notificarSesion(sesion);
    return sesion;
  } catch (error) {
    if (error instanceof ApiError && (error.estado === 400 || error.estado === 401)) {
      return null;
    }
    throw error;
  }
}

export async function cerrarSesion(): Promise<void> {
  try {
    await solicitar<{ ok: boolean }>('/auth/cierre', { method: 'POST' });
  } catch {
    // Aunque falle la red, la sesión local se cierra igual.
  } finally {
    guardarToken(null);
  }
}

export function listarTratamientos(opciones?: { incluirInactivos?: boolean }): Promise<Tratamiento[]> {
  const q = opciones?.incluirInactivos ? '?incluirInactivos=true' : '';
  return solicitar<Tratamiento[]>(`/tratamientos${q}`);
}

export function crearTratamiento(datos: { nombre: string; duracionMin: number }): Promise<Tratamiento> {
  return solicitar<Tratamiento>('/tratamientos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
  });
}

export function actualizarTratamiento(
  id: string,
  datos: { nombre?: string; duracionMin?: number; activo?: boolean },
): Promise<Tratamiento> {
  return solicitar<Tratamiento>(`/tratamientos/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
  });
}

export function listarProfesionales(tratamientoId?: string): Promise<Profesional[]> {
  const consulta = tratamientoId
    ? `?tratamientoId=${encodeURIComponent(tratamientoId)}`
    : '';
  return solicitar<Profesional[]>(`/profesionales${consulta}`);
}

export function buscarPacientes(buscar?: string): Promise<PacienteResumen[]> {
  const consulta = buscar?.trim()
    ? `?buscar=${encodeURIComponent(buscar.trim())}`
    : '';
  return solicitar<PacienteResumen[]>(`/pacientes${consulta}`);
}

export function crearPaciente(datos: {
  nombre: string;
  apellido: string;
  celular: string;
}): Promise<PacienteResumen> {
  return solicitar<PacienteResumen>('/pacientes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
  });
}

export function obtenerAgenda(dia: string, profesionalId?: string): Promise<AgendaDia> {
  const params = new URLSearchParams({ dia });
  if (profesionalId) params.set('profesionalId', profesionalId);
  return solicitar<AgendaDia>(`/agenda?${params.toString()}`);
}

export function obtenerDisponibilidad(datos: {
  dia: string;
  tratamientoId: string;
  profesionalId?: string;
  excluirCitaId?: string;
}): Promise<DisponibilidadDia> {
  const params = new URLSearchParams({
    dia: datos.dia,
    tratamientoId: datos.tratamientoId,
  });
  if (datos.profesionalId) params.set('profesionalId', datos.profesionalId);
  if (datos.excluirCitaId) params.set('excluirCitaId', datos.excluirCitaId);
  return solicitar<DisponibilidadDia>(`/disponibilidad?${params.toString()}`);
}

export function crearCita(
  datos: {
    pacienteId?: string;
    tratamientoId: string;
    horarioId: string;
    duracionMin?: number;
  },
  claveIdempotencia: string,
): Promise<CitaDetalle> {
  return solicitar<CitaDetalle>('/citas', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': claveIdempotencia,
    },
    body: JSON.stringify(datos),
  });
}

export interface CitasPaciente {
  proximas: CitaDetalle[];
  pasadas: CitaDetalle[];
}

export function listarMisCitas(): Promise<CitasPaciente> {
  return solicitar<CitasPaciente>('/citas/mias');
}

export function confirmarCita(
  id: string,
  duracionMin?: number,
): Promise<CitaDetalle> {
  return solicitar<CitaDetalle>(`/citas/${encodeURIComponent(id)}/confirmacion`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(duracionMin === undefined ? {} : { duracionMin }),
  });
}

export function reprogramarCita(id: string, horarioId: string): Promise<CitaDetalle> {
  return solicitar<CitaDetalle>(`/citas/${encodeURIComponent(id)}/reprogramacion`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ horarioId }),
  });
}

export function cancelarCita(id: string): Promise<CitaDetalle> {
  return solicitar<CitaDetalle>(`/citas/${encodeURIComponent(id)}/cancelacion`, {
    method: 'POST',
  });
}

export function deshacerCancelacion(id: string): Promise<CitaDetalle> {
  return solicitar<CitaDetalle>(
    `/citas/${encodeURIComponent(id)}/cancelacion/deshacer`,
    { method: 'POST' },
  );
}

export function iniciarAtencion(id: string): Promise<CitaDetalle> {
  return solicitar<CitaDetalle>(`/citas/${encodeURIComponent(id)}/atencion`, {
    method: 'POST',
  });
}

export function finalizarAtencion(id: string): Promise<CitaDetalle> {
  return solicitar<CitaDetalle>(`/citas/${encodeURIComponent(id)}/finalizacion`, {
    method: 'POST',
  });
}


export function obtenerResumenReportes(params: { desde?: string; hasta?: string } = {}): Promise<ReporteResumen> {
  const q = new URLSearchParams();
  if (params.desde) q.set('desde', params.desde);
  if (params.hasta) q.set('hasta', params.hasta);
  const suf = q.toString() ? `?${q.toString()}` : '';
  return solicitar<ReporteResumen>(`/reportes/resumen${suf}`);
}
