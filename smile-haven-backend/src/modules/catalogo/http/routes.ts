import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { autenticar, requerirRoles } from '../../auth/http/guards.js';
import {
  actualizarTratamiento,
  crearTratamiento,
  listarProfesionales,
  listarTratamientos,
} from '../application/catalogo-service.js';

const esquemaFiltroProfesionales = z.object({
  tratamientoId: z.string().trim().min(1).max(64).optional(),
});

const esquemaFiltroTratamientos = z.object({
  incluirInactivos: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

const esquemaCrearTratamiento = z.object({
  nombre: z.string().trim().min(2).max(120),
  duracionMin: z.coerce.number().int(),
});

const esquemaActualizarTratamiento = z
  .object({
    nombre: z.string().trim().min(2).max(120).optional(),
    duracionMin: z.coerce.number().int().optional(),
    activo: z.boolean().optional(),
  })
  .refine((v) => v.nombre !== undefined || v.duracionMin !== undefined || v.activo !== undefined, {
    message: 'Debes enviar al menos un campo para actualizar',
  });

export async function registrarRutasCatalogo(app: FastifyInstance): Promise<void> {
  app.get('/tratamientos', { preHandler: [autenticar] }, async (request) => {
    const { incluirInactivos } = esquemaFiltroTratamientos.parse(request.query);
    const puedeVerInactivos = request.actor?.rol === 'admin';
    return listarTratamientos({ incluirInactivos: incluirInactivos && puedeVerInactivos });
  });

  app.post(
    '/tratamientos',
    { preHandler: [autenticar, requerirRoles(['admin'])] },
    async (request, reply) => {
      const datos = esquemaCrearTratamiento.parse(request.body);
      const tratamiento = await crearTratamiento({ ...datos, actorCuentaId: request.actor!.cuentaId });
      return reply.status(201).send(tratamiento);
    },
  );

  app.patch(
    '/tratamientos/:id',
    { preHandler: [autenticar, requerirRoles(['admin'])] },
    async (request) => {
      const { id } = z.object({ id: z.string().trim().min(1) }).parse(request.params);
      const datos = esquemaActualizarTratamiento.parse(request.body);
      const entrada: { nombre?: string; duracionMin?: number; activo?: boolean; actorCuentaId: string } = {
        actorCuentaId: request.actor!.cuentaId,
      };
      if (datos.nombre !== undefined) entrada.nombre = datos.nombre;
      if (datos.duracionMin !== undefined) entrada.duracionMin = datos.duracionMin;
      if (datos.activo !== undefined) entrada.activo = datos.activo;
      return actualizarTratamiento(id, entrada);
    },
  );

  app.get('/profesionales', { preHandler: [autenticar] }, async (request) => {
    const { tratamientoId } = esquemaFiltroProfesionales.parse(request.query);
    return listarProfesionales(tratamientoId);
  });
}
