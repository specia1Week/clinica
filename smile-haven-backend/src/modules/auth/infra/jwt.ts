import { SignJWT, errors as joseErrors, jwtVerify } from 'jose';
import { env } from '../../../config/env.js';
import { errores } from '../../../shared/errors/app-error.js';
import { uuidv7 } from '../../../shared/ids/uuid.js';
import { esRolValido, type ActorAutenticado, type RolUsuario } from '../domain/tipos.js';

const encoder = new TextEncoder();

function obtenerClaveSecreta(): Uint8Array {
  return encoder.encode(env.JWT_ACCESS_SECRET);
}

export async function emitirJwtAcceso(datos: {
  cuentaId: string;
  rol: RolUsuario;
}): Promise<{ token: string; expiraEnSegundos: number; jti: string }> {
  const jti = uuidv7();
  const ahoraSeg = Math.floor(Date.now() / 1000);
  const expSeg = ahoraSeg + env.JWT_ACCESS_TTL_SECONDS;

  const token = await new SignJWT({ rol: datos.rol })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT', kid: env.JWT_KEY_ID })
    .setSubject(datos.cuentaId)
    .setIssuer(env.JWT_ISSUER)
    .setAudience(env.JWT_AUDIENCE)
    .setJti(jti)
    .setIssuedAt(ahoraSeg)
    .setExpirationTime(expSeg)
    .sign(obtenerClaveSecreta());

  return {
    token,
    expiraEnSegundos: env.JWT_ACCESS_TTL_SECONDS,
    jti,
  };
}

export async function verificarJwtAcceso(token: string): Promise<ActorAutenticado> {
  try {
    const { payload } = await jwtVerify(token, obtenerClaveSecreta(), {
      algorithms: ['HS256'],
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
      requiredClaims: ['sub', 'rol', 'iss', 'aud', 'iat', 'exp', 'jti'],
    });

    if (
      typeof payload.sub !== 'string' ||
      payload.sub.length === 0 ||
      typeof payload.jti !== 'string' ||
      payload.jti.length === 0 ||
      !esRolValido(payload['rol'])
    ) {
      throw errores.sesionRevocada();
    }

    return {
      cuentaId: payload.sub,
      rol: payload['rol'],
      jti: payload.jti,
    };
  } catch (error) {
    if (error instanceof joseErrors.JWTExpired) {
      throw errores.tokenVencido();
    }
    throw errores.sesionRevocada();
  }
}
