import { env } from '../../../config/env.js';
import { conTransaccion, esViolacionUnica } from '../../../shared/db/transaction.js';
import { AppError, errores } from '../../../shared/errors/app-error.js';
import { uuidv7 } from '../../../shared/ids/uuid.js';
import { logger } from '../../../shared/logging/logger.js';
import { ahoraUtc, sumarDias } from '../../../shared/time/utc.js';
import { crearPacienteEnTx, obtenerPacientePorId } from '../../pacientes/index.js';
import { capitalizarNombreVisible, claveBusquedaNombre, nombreCompleto as construirNombreCompleto, normalizarTextoNombre } from '../../pacientes/domain/validaciones.js';
import {
  normalizarCorreo,
  type ActorAutenticado,
  type RolPersonal,
  type RolUsuario,
} from '../domain/tipos.js';
import {
  actualizarUltimoAcceso,
  bloquearTokenRefrescoPorHash,
  buscarCuentaPorCorreo,
  buscarCuentaPorId,
  buscarTokenRefrescoPorHash,
  crearCuenta,
  crearTokenRefresco,
  marcarTokenRefrescoUsado,
  revocarFamiliaTokens,
} from '../infra/auth-repo.js';
import { emitirJwtAcceso } from '../infra/jwt.js';
import {
  hashearContrasena,
  simularVerificacionDummy,
  verificarContrasena,
} from '../infra/password.js';
import {
  asegurarDentroDeLimiteLogin,
  limpiarIntentosLogin,
  registrarFalloLogin,
} from '../infra/rate-limiter.js';
import {
  generarTokenRefrescoOpaco,
  hashearTokenRefresco,
} from '../infra/refresh-token.js';

export interface UsuarioRespuesta {
  id: string;
  correo: string;
  rol: RolUsuario;
  pacienteId: string | null;
  paciente?: {
    id: string;
    nombre: string;
    apellido: string;
    nombreCompleto: string;
    celular: string;
  };
}

export interface SesionEmitida {
  accessToken: string;
  expiresIn: number;
  usuario: UsuarioRespuesta;
  refreshToken: string;
  refreshExpiraEn: Date;
}

export function verificarRol(
  actor: ActorAutenticado | undefined,
  rolesPermitidos: readonly RolUsuario[],
): asserts actor is ActorAutenticado {
  if (!actor) {
    throw errores.noAutenticado();
  }
  if (!rolesPermitidos.includes(actor.rol)) {
    throw errores.sinPermiso();
  }
}

export async function obtenerPacienteIdDeCuenta(cuentaId: string): Promise<string> {
  const cuenta = await buscarCuentaPorId(cuentaId);
  if (!cuenta) {
    throw errores.sesionRevocada();
  }
  if (!cuenta.pacienteId) {
    throw errores.sinPermiso();
  }
  return cuenta.pacienteId;
}

function calcularExpiracionRefresco(ahora: Date, limiteFamilia: Date): Date {
  const candidato = sumarDias(ahora, env.REFRESH_TTL_DAYS);
  return candidato.getTime() < limiteFamilia.getTime() ? candidato : limiteFamilia;
}

export async function registrarPaciente(entrada: {
  nombre: string;
  apellido: string;
  celular: string;
  correo: string;
  contrasena: string;
}): Promise<SesionEmitida> {
  const correo = normalizarCorreo(entrada.correo);
  const contrasenaHash = await hashearContrasena(entrada.contrasena);
  const ahora = ahoraUtc();
  const familiaId = uuidv7();
  const familiaExpiraEn = sumarDias(ahora, env.REFRESH_ABSOLUTE_TTL_DAYS);
  const refreshExpiraEn = calcularExpiracionRefresco(ahora, familiaExpiraEn);
  const refresh = generarTokenRefrescoOpaco();

  try {
    const { cuenta, paciente } = await conTransaccion(async (tx) => {
      const pacienteCreado = await crearPacienteEnTx(tx, {
        nombre: entrada.nombre,
        apellido: entrada.apellido,
        celular: entrada.celular,
      });

      const cuentaCreada = await crearCuenta(tx, {
        id: uuidv7(),
        pacienteId: pacienteCreado.id,
        correo,
        contrasenaHash,
        rol: 'paciente',
        creadoEn: ahora,
      });

      await actualizarUltimoAcceso(tx, cuentaCreada.id, ahora);

      await crearTokenRefresco(tx, {
        id: uuidv7(),
        cuentaId: cuentaCreada.id,
        familiaId,
        hash: refresh.hash,
        creadoEn: ahora,
        expiraEn: refreshExpiraEn,
        familiaExpiraEn,
      });

      return { cuenta: cuentaCreada, paciente: pacienteCreado };
    });

    const jwt = await emitirJwtAcceso({ cuentaId: cuenta.id, rol: cuenta.rol });
    logger.info({ cuentaId: cuenta.id, rol: cuenta.rol }, 'Paciente registrado');

    return {
      accessToken: jwt.token,
      expiresIn: jwt.expiraEnSegundos,
      refreshToken: refresh.plano,
      refreshExpiraEn,
      usuario: {
        id: cuenta.id,
        correo: cuenta.correo,
        rol: cuenta.rol,
        pacienteId: paciente.id,
        paciente: {
          id: paciente.id,
          nombre: paciente.nombre,
          apellido: paciente.apellido,
          nombreCompleto: paciente.nombreCompleto,
          celular: paciente.celular,
        },
      },
    };
  } catch (error) {
    if (esViolacionUnica(error, 'Cuenta_correo_key') || esViolacionUnica(error)) {
      throw errores.correoYaRegistrado();
    }
    throw error;
  }
}

export async function crearCuentaPersonal(entrada: {
  correo: string;
  contrasena: string;
  rol: RolPersonal;
}): Promise<UsuarioRespuesta> {
  const correo = normalizarCorreo(entrada.correo);
  const contrasenaHash = await hashearContrasena(entrada.contrasena);
  const ahora = ahoraUtc();

  try {
    const cuenta = await conTransaccion(async (tx) =>
      crearCuenta(tx, {
        id: uuidv7(),
        pacienteId: null,
        correo,
        contrasenaHash,
        rol: entrada.rol,
        creadoEn: ahora,
      }),
    );

    logger.info({ cuentaId: cuenta.id, rol: cuenta.rol }, 'Cuenta de personal creada');
    return {
      id: cuenta.id,
      correo: cuenta.correo,
      rol: cuenta.rol,
      pacienteId: null,
    };
  } catch (error) {
    if (esViolacionUnica(error, 'Cuenta_correo_key') || esViolacionUnica(error)) {
      throw errores.correoYaRegistrado();
    }
    throw error;
  }
}

export async function iniciarSesion(
  entrada: { correo: string; contrasena: string },
  ip: string,
): Promise<SesionEmitida> {
  const correo = normalizarCorreo(entrada.correo);
  asegurarDentroDeLimiteLogin(correo, ip);

  const cuenta = await buscarCuentaPorCorreo(correo);
  if (!cuenta) {
    await simularVerificacionDummy(entrada.contrasena);
    registrarFalloLogin(correo, ip);
    throw errores.credencialesInvalidas();
  }

  const coincide = await verificarContrasena(cuenta.contrasenaHash, entrada.contrasena);
  if (!coincide) {
    registrarFalloLogin(correo, ip);
    throw errores.credencialesInvalidas();
  }

  limpiarIntentosLogin(correo, ip);

  const ahora = ahoraUtc();
  const familiaId = uuidv7();
  const familiaExpiraEn = sumarDias(ahora, env.REFRESH_ABSOLUTE_TTL_DAYS);
  const refreshExpiraEn = calcularExpiracionRefresco(ahora, familiaExpiraEn);
  const refresh = generarTokenRefrescoOpaco();

  await conTransaccion(async (tx) => {
    await actualizarUltimoAcceso(tx, cuenta.id, ahora);
    await crearTokenRefresco(tx, {
      id: uuidv7(),
      cuentaId: cuenta.id,
      familiaId,
      hash: refresh.hash,
      creadoEn: ahora,
      expiraEn: refreshExpiraEn,
      familiaExpiraEn,
    });
  });

  const jwt = await emitirJwtAcceso({ cuentaId: cuenta.id, rol: cuenta.rol });
  const usuario: UsuarioRespuesta = {
    id: cuenta.id,
    correo: cuenta.correo,
    rol: cuenta.rol,
    pacienteId: cuenta.pacienteId,
  };

  if (cuenta.pacienteId) {
    const paciente = await obtenerPacientePorId(cuenta.pacienteId);
    usuario.paciente = {
      id: paciente.id,
      nombre: paciente.nombre,
      apellido: (paciente as any).apellido ?? '',
      nombreCompleto: (paciente as any).nombreCompleto ?? paciente.nombre,
      celular: paciente.celular,
    };
  }

  logger.info({ cuentaId: cuenta.id, rol: cuenta.rol }, 'Inicio de sesión exitoso');
  return {
    accessToken: jwt.token,
    expiresIn: jwt.expiraEnSegundos,
    refreshToken: refresh.plano,
    refreshExpiraEn,
    usuario,
  };
}

type ResultadoRefrescoTx =
  | {
      ok: true;
      cuenta: { id: string; correo: string; rol: RolUsuario; pacienteId: string | null };
      nuevoRefreshPlano: string;
      nuevoRefreshExpiraEn: Date;
    }
  | {
      ok: false;
      error: AppError;
    };

export async function refrescarSesion(tokenPlano: string): Promise<SesionEmitida> {
  const hash = hashearTokenRefresco(tokenPlano);
  const ahora = ahoraUtc();
  const nuevoRefresh = generarTokenRefrescoOpaco();

  // Retornamos error discriminado para que el commit persista la revocación de familia.
  const resultado = await conTransaccion<ResultadoRefrescoTx>(async (tx) => {
    const token = await bloquearTokenRefrescoPorHash(tx, hash);
    if (!token) {
      return { ok: false, error: errores.sesionRevocada() };
    }

    if (token.usadoEn !== null || token.revocadoEn !== null) {
      await revocarFamiliaTokens(tx, token.familiaId, ahora);
      logger.warn(
        { cuentaId: token.cuentaId, familiaId: token.familiaId },
        'Reutilización de token de refresco detectada; familia revocada',
      );
      return { ok: false, error: errores.sesionRevocada() };
    }

    if (
      token.expiraEn.getTime() <= ahora.getTime() ||
      token.familiaExpiraEn.getTime() <= ahora.getTime()
    ) {
      await revocarFamiliaTokens(tx, token.familiaId, ahora);
      return { ok: false, error: errores.tokenVencido() };
    }

    const cuenta = await buscarCuentaPorId(token.cuentaId, tx);
    if (!cuenta) {
      await revocarFamiliaTokens(tx, token.familiaId, ahora);
      return { ok: false, error: errores.sesionRevocada() };
    }

    const nuevoRefreshExpiraEn = calcularExpiracionRefresco(ahora, token.familiaExpiraEn);

    await marcarTokenRefrescoUsado(tx, token.id, ahora);
    await crearTokenRefresco(tx, {
      id: uuidv7(),
      cuentaId: cuenta.id,
      familiaId: token.familiaId,
      hash: nuevoRefresh.hash,
      creadoEn: ahora,
      expiraEn: nuevoRefreshExpiraEn,
      familiaExpiraEn: token.familiaExpiraEn,
    });

    return {
      ok: true,
      cuenta: {
        id: cuenta.id,
        correo: cuenta.correo,
        rol: cuenta.rol,
        pacienteId: cuenta.pacienteId,
      },
      nuevoRefreshPlano: nuevoRefresh.plano,
      nuevoRefreshExpiraEn,
    };
  });

  if (!resultado.ok) {
    throw resultado.error;
  }

  const jwt = await emitirJwtAcceso({
    cuentaId: resultado.cuenta.id,
    rol: resultado.cuenta.rol,
  });

  const usuario: UsuarioRespuesta = {
    id: resultado.cuenta.id,
    correo: resultado.cuenta.correo,
    rol: resultado.cuenta.rol,
    pacienteId: resultado.cuenta.pacienteId,
  };

  if (resultado.cuenta.pacienteId) {
    const paciente = await obtenerPacientePorId(resultado.cuenta.pacienteId);
    usuario.paciente = {
      id: paciente.id,
      nombre: paciente.nombre,
      apellido: (paciente as any).apellido ?? '',
      nombreCompleto: (paciente as any).nombreCompleto ?? paciente.nombre,
      celular: paciente.celular,
    };
  }

  return {
    accessToken: jwt.token,
    expiresIn: jwt.expiraEnSegundos,
    refreshToken: resultado.nuevoRefreshPlano,
    refreshExpiraEn: resultado.nuevoRefreshExpiraEn,
    usuario,
  };
}

export async function cerrarSesion(tokenPlano: string | undefined): Promise<void> {
  if (!tokenPlano) return;

  const hash = hashearTokenRefresco(tokenPlano);
  const token = await buscarTokenRefrescoPorHash(hash);
  if (!token) return;

  const ahora = ahoraUtc();
  await conTransaccion(async (tx) => {
    await revocarFamiliaTokens(tx, token.familiaId, ahora);
  });

  logger.info(
    { cuentaId: token.cuentaId, familiaId: token.familiaId },
    'Sesión cerrada y familia revocada',
  );
}

export async function obtenerPerfilAutenticado(
  actor: ActorAutenticado,
): Promise<UsuarioRespuesta> {
  const cuenta = await buscarCuentaPorId(actor.cuentaId);
  if (!cuenta) {
    throw errores.sesionRevocada();
  }

  const respuesta: UsuarioRespuesta = {
    id: cuenta.id,
    correo: cuenta.correo,
    rol: cuenta.rol,
    pacienteId: cuenta.pacienteId,
  };

  if (cuenta.pacienteId) {
    const paciente = await obtenerPacientePorId(cuenta.pacienteId);
    respuesta.paciente = {
      id: paciente.id,
      nombre: paciente.nombre,
      apellido: (paciente as any).apellido ?? '',
      nombreCompleto: (paciente as any).nombreCompleto ?? paciente.nombre,
      celular: paciente.celular,
    };
  }

  return respuesta;
}
