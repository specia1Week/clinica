import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { autenticar, requerirRoles } from '../../auth/http/guards.js';
import { consultarNotificaciones } from '../application/notificaciones-service.js';

const esquemaLista = z.object({
  estado: z.enum(['pendiente', 'enviada', 'fallida']).optional(),
  citaId: z.string().trim().min(1).optional(),
  desde: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  hasta: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  cursor: z.string().trim().min(1).optional(),
  limite: z.coerce.number().int().positive().max(100).optional(),
});

export async function registrarRutasNotificaciones(app: FastifyInstance): Promise<void> {
  app.get(
    '/notificaciones',
    { preHandler: [autenticar, requerirRoles(['recepcion', 'admin'])] },
    async (request) => {
      const q = esquemaLista.parse(request.query);
      return consultarNotificaciones(q);
    },
  );
}
