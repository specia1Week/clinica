import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { autenticar, requerirRoles } from '../../auth/http/guards.js';
import { obtenerAgenda } from '../application/agenda-service.js';

const esquemaAgenda = z.object({
  dia: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida').optional(),
  profesionalId: z.string().trim().min(1).max(64).optional(),
});

export async function registrarRutasAgenda(app: FastifyInstance): Promise<void> {
  app.get(
    '/agenda',
    { preHandler: [autenticar, requerirRoles(['recepcion', 'profesional', 'admin'])] },
    async (request) => {
      const { dia, profesionalId } = esquemaAgenda.parse(request.query);
      return obtenerAgenda(dia, profesionalId);
    },
  );
}
