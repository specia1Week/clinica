import type { FastifyRequest, preHandlerHookHandler } from 'fastify';
import { errores } from '../../../shared/errors/app-error.js';
import { verificarRol } from '../application/auth-service.js';
import type { ActorAutenticado, RolUsuario } from '../domain/tipos.js';
import { verificarJwtAcceso } from '../infra/jwt.js';

declare module 'fastify' {
  interface FastifyRequest {
    actor?: ActorAutenticado;
  }
}

function extraerTokenBearer(request: FastifyRequest): string {
  const header = request.headers.authorization;
  if (typeof header !== 'string') {
    throw errores.noAutenticado();
  }
  const match = /^Bearer\s+([^\s]+)$/i.exec(header.trim());
  if (!match?.[1]) {
    throw errores.noAutenticado();
  }
  return match[1];
}

export const autenticar: preHandlerHookHandler = async (request) => {
  const token = extraerTokenBearer(request);
  request.actor = await verificarJwtAcceso(token);
};

export function requerirRoles(rolesPermitidos: readonly RolUsuario[]): preHandlerHookHandler {
  return async (request) => {
    verificarRol(request.actor, rolesPermitidos);
  };
}
