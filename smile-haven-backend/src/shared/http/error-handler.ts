import type { FastifyError, FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import { AppError, errores } from '../errors/app-error.js';
import { logger, obtenerTraceId } from '../logging/logger.js';

interface RespuestaErrorHttp {
  codigo: string;
  mensaje: string;
  traceId: string | undefined;
  detalles?: unknown;
}

function formatearRespuestaError(err: AppError): RespuestaErrorHttp {
  const respuesta: RespuestaErrorHttp = {
    codigo: err.code,
    mensaje: err.message,
    traceId: obtenerTraceId(),
  };
  if (err.details !== undefined) {
    respuesta.detalles = err.details;
  }
  return respuesta;
}

/** Códigos estables para los errores 4xx que genera Fastify antes de llegar a una ruta. */
const CODIGO_POR_ESTADO_CLIENTE: Record<number, string> = {
  400: 'VALIDACION_FALLIDA',
  401: 'NO_AUTENTICADO',
  403: 'SIN_PERMISO',
  404: 'NO_ENCONTRADO',
  405: 'METODO_NO_PERMITIDO',
  408: 'TIEMPO_AGOTADO',
  413: 'ENTIDAD_DEMASIADO_GRANDE',
  415: 'TIPO_CONTENIDO_NO_SOPORTADO',
  422: 'VALIDACION_FALLIDA',
};

/** Traduce un 4xx de Fastify (415, 405, 413, ...) a un AppError con el mismo estado. */
function errorClienteFastify(fastifyErr: Partial<FastifyError>): AppError | null {
  if (typeof fastifyErr.statusCode !== 'number') {
    return null;
  }
  const status = fastifyErr.statusCode;
  if (status < 400 || status >= 500) {
    return null;
  }
  const codigo = CODIGO_POR_ESTADO_CLIENTE[status] ?? 'SOLICITUD_INVALIDA';
  const mensaje = typeof fastifyErr.message === 'string' ? fastifyErr.message : 'Solicitud inválida';
  return new AppError(codigo, status, mensaje);
}

export function registrarManejadorErrores(app: FastifyInstance): void {
  app.setErrorHandler((error: unknown, request, reply) => {
    const traceId = obtenerTraceId();

    if (error instanceof ZodError) {
      const detalles = error.issues.map((issue) => {
        const params = (issue as unknown as { params?: Record<string, unknown> }).params;
        const campoParam = typeof params?.['campo'] === 'string' ? params['campo'] : undefined;
        const codigo = typeof params?.['codigo'] === 'string' ? params['codigo'] : undefined;
        return {
          campo: campoParam ?? issue.path.join('.'),
          mensaje: issue.message,
          ...(codigo ? { codigo } : {}),
        };
      });
      const appErr = new AppError('VALIDACION_FALLIDA', 422, 'Datos de entrada inválidos', detalles);
      logger.warn({ err: appErr, traceId, detalles }, 'error de validacion');
      return reply.status(appErr.httpStatus).send(formatearRespuestaError(appErr));
    }

    if (error instanceof AppError) {
      const nivel = error.httpStatus >= 500 ? 'error' : 'warn';
      logger[nivel]({ err: error, traceId, code: error.code }, error.message);
      return reply.status(error.httpStatus).send(formatearRespuestaError(error));
    }

    const fastifyErr = error as Partial<FastifyError>;
    const errorCliente = errorClienteFastify(fastifyErr);
    if (errorCliente) {
      logger.warn(
        { err: error, traceId, statusCode: errorCliente.httpStatus, code: errorCliente.code },
        errorCliente.message,
      );
      return reply.status(errorCliente.httpStatus).send(formatearRespuestaError(errorCliente));
    }

    logger.error({ err: error, traceId }, 'error no controlado');
    const interno = errores.errorInterno();
    return reply.status(interno.httpStatus).send(formatearRespuestaError(interno));
  });
}
