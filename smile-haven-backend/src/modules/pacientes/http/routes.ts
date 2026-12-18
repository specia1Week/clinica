import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { autenticar, requerirRoles } from '../../auth/http/guards.js';
import { buscarPacientes, crearPaciente } from '../application/servicio-pacientes.js';
import {
  esquemaApellido,
  esquemaCelularBoliviano,
  esquemaNombre,
} from '../domain/validaciones.js';

const esquemaBusqueda = z.object({
  buscar: z.string().trim().max(80).optional(),
});

const esquemaNuevoPaciente = z.object({
  nombre: esquemaNombre,
  apellido: esquemaApellido,
  celular: esquemaCelularBoliviano,
});

export async function registrarRutasPacientes(app: FastifyInstance): Promise<void> {
  app.get(
    '/pacientes',
    { preHandler: [autenticar, requerirRoles(['recepcion', 'profesional', 'admin'])] },
    async (request) => {
      const { buscar } = esquemaBusqueda.parse(request.query);
      return buscarPacientes(buscar);
    },
  );

  app.post(
    '/pacientes',
    { preHandler: [autenticar, requerirRoles(['recepcion', 'admin'])] },
    async (request, reply) => {
      const datos = esquemaNuevoPaciente.parse(request.body);
      const paciente = await crearPaciente(datos);
      return reply.status(201).send(paciente);
    },
  );
}
