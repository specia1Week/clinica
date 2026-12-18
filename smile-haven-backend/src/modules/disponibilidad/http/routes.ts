import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { autenticar, requerirRoles } from '../../auth/http/guards.js';
import { obtenerDisponibilidad } from '../application/disponibilidad-service.js';

const esquemaDisponibilidad = z.object({
  dia: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida'),
  tratamientoId: z.string().trim().min(1).max(64),
  profesionalId: z.string().trim().min(1).max(64).optional(),
  excluirCitaId: z.string().trim().min(1).max(64).optional(),
});

export async function registrarRutasDisponibilidad(app: FastifyInstance): Promise<void> {
  app.get(
    '/disponibilidad',
    { preHandler: [autenticar, requerirRoles(['paciente', 'recepcion', 'profesional', 'admin'])] },
    async (request) => {
      const datos = esquemaDisponibilidad.parse(request.query);
      return obtenerDisponibilidad(datos);
    },
  );
}
