import Fastify, { type FastifyInstance } from 'fastify';
import { verificarConexionDb } from '../db/transaction.js';
import { registrarManejadorErrores } from './error-handler.js';
import { registrarPluginsComunes } from './plugins.js';
import { registrarTrazabilidadHttp } from './trace.js';

export type RegistradorRutas = (app: FastifyInstance) => Promise<void> | void;

export async function crearServidorApi(
  modulos: readonly RegistradorRutas[] = [],
): Promise<FastifyInstance> {
  const app = Fastify({
    logger: false,
    trustProxy: true,
  });

  registrarTrazabilidadHttp(app);
  await registrarPluginsComunes(app);
  registrarManejadorErrores(app);

  app.get('/health/live', async () => ({ ok: true }));

  app.get('/health/ready', async (_request, reply) => {
    const dbOk = await verificarConexionDb();
    if (!dbOk) {
      return reply.status(503).send({
        ok: false,
        codigo: 'SERVICIO_NO_DISPONIBLE',
        db: 'down',
      });
    }
    return { ok: true, db: 'up' };
  });

  for (const registrar of modulos) {
    await registrar(app);
  }

  return app;
}
