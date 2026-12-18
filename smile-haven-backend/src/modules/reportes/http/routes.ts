import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { autenticar, requerirRoles } from '../../auth/http/guards.js';
import { obtenerResumenReportes } from '../application/reportes-service.js';

const esquema = z.object({
  desde: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  hasta: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export async function registrarRutasReportes(app: FastifyInstance): Promise<void> {
  app.get(
    '/reportes/resumen',
    { preHandler: [autenticar, requerirRoles(['recepcion', 'admin'])] },
    async (request) => {
      const q = esquema.parse(request.query);
      return obtenerResumenReportes(q);
    },
  );
}
