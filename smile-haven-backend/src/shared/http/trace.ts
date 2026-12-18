import type { FastifyInstance } from 'fastify';
import { uuidv7 } from '../ids/uuid.js';
import { conTraza, logger } from '../logging/logger.js';

declare module 'fastify' {
  interface FastifyRequest {
    traceId: string;
    inicioMs: number;
  }
}

const TRACE_HEADER = 'x-trace-id';
const TRACE_ID_REGEX = /^[a-zA-Z0-9._-]{8,64}$/;

export function registrarTrazabilidadHttp(app: FastifyInstance): void {
  app.decorateRequest('traceId', '');
  app.decorateRequest('inicioMs', 0);

  app.addHook('onRequest', (request, reply, done) => {
    const recibido = request.headers[TRACE_HEADER];
    const traceId =
      typeof recibido === 'string' && TRACE_ID_REGEX.test(recibido.trim())
        ? recibido.trim()
        : uuidv7();

    request.traceId = traceId;
    request.inicioMs = Date.now();
    void reply.header(TRACE_HEADER, traceId);

    conTraza(traceId, done);
  });

  app.addHook('onResponse', async (request, reply) => {
    const duracionMs = Math.max(0, Date.now() - request.inicioMs);
    logger.info(
      {
        metodo: request.method,
        ruta: request.url,
        estadoHttp: reply.statusCode,
        duracionMs,
      },
      'Solicitud HTTP completada',
    );
  });
}
