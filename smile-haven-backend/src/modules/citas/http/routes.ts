import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { errores } from '../../../shared/errors/app-error.js';
import { autenticar, requerirRoles } from '../../auth/http/guards.js';
import { obtenerPacienteIdDeCuenta } from '../../auth/application/auth-service.js';
import {
  cancelarCita,
  confirmarCita,
  citasDePaciente,
  crearCitaParaPaciente,
  deshacerCancelacion,
  finalizarAtencion,
  iniciarAtencion,
  obtenerCita,
  obtenerCitaDePaciente,
  reprogramarCita,
} from '../application/citas-service.js';
import { DURACION_MAXIMA_MIN, DURACION_MINIMA_MIN, PASO_BLOQUE_MIN } from '../domain/tiempos.js';

const ROLES_AGENDA = ['recepcion', 'profesional', 'admin'] as const;
const ROLES_GESTION = ['recepcion', 'admin'] as const;
const ROLES_CREAR_CITA = ['paciente', 'recepcion', 'admin'] as const;
const ROLES_LEER_CITA = ['paciente', 'recepcion', 'profesional', 'admin'] as const;
const ROLES_CANCELAR_CITA = ['paciente', 'recepcion', 'profesional', 'admin'] as const;

const esquemaId = z.object({
  id: z.string().trim().min(1).max(64),
});

const esquemaDuracion = z
  .number({ error: 'La duración debe ser un número' })
  .int('La duración debe ser un número entero')
  .min(DURACION_MINIMA_MIN, `La duración mínima es ${DURACION_MINIMA_MIN} minutos`)
  .max(DURACION_MAXIMA_MIN, `La duración máxima es ${DURACION_MAXIMA_MIN} minutos`)
  .refine(
    (valor) => valor % PASO_BLOQUE_MIN === 0,
    `La duración debe ser múltiplo de ${PASO_BLOQUE_MIN} minutos`,
  );

const esquemaCrearCita = z.object({
  pacienteId: z.string().trim().min(1).max(64).optional(),
  tratamientoId: z.string({ error: 'El tratamiento es obligatorio' }).trim().min(1).max(64),
  horarioId: z.string({ error: 'El horario es obligatorio' }).trim().min(1).max(64),
  duracionMin: esquemaDuracion.optional(),
});

const esquemaConfirmar = z.object({
  duracionMin: esquemaDuracion.optional(),
});

const esquemaReprogramar = z.object({
  horarioId: z.string({ error: 'El nuevo horario es obligatorio' }).trim().min(1).max(64),
});

function leerClaveIdempotencia(request: FastifyRequest): string {
  const valor = request.headers['idempotency-key'];
  if (typeof valor !== 'string') {
    throw errores.idempotencyKeyRequerida();
  }
  const clave = valor.trim();
  if (clave.length < 8 || clave.length > 200) {
    throw errores.idempotencyKeyRequerida();
  }
  return clave;
}

export async function registrarRutasCitas(app: FastifyInstance): Promise<void> {
  app.post(
    '/citas',
    { preHandler: [autenticar, requerirRoles([...ROLES_CREAR_CITA])] },
    async (request, reply) => {
      const datos = esquemaCrearCita.parse(request.body);
      const clave = leerClaveIdempotencia(request);
      const actor = request.actor!;
      const pacienteId = actor.rol === 'paciente'
        ? await obtenerPacienteIdDeCuenta(actor.cuentaId)
        : datos.pacienteId;
      if (!pacienteId) throw errores.validacion('El paciente es obligatorio');
      const resultado = await crearCitaParaPaciente(
        { ...datos, pacienteId, ...(actor.rol === 'paciente' ? { actor } : {}) },
        clave,
      );
      return reply.status(resultado.estadoHttp).send(resultado.cuerpo);
    },
  );

  app.get(
    '/citas/mias',
    { preHandler: [autenticar, requerirRoles(['paciente'])] },
    async (request) => {
      const pacienteId = await obtenerPacienteIdDeCuenta(request.actor!.cuentaId);
      return citasDePaciente(pacienteId);
    },
  );

  app.get(
    '/citas/:id',
    { preHandler: [autenticar, requerirRoles([...ROLES_LEER_CITA])] },
    async (request) => {
      const { id } = esquemaId.parse(request.params);
      if (request.actor!.rol === 'paciente') {
        const pacienteId = await obtenerPacienteIdDeCuenta(request.actor!.cuentaId);
        return obtenerCitaDePaciente(id, pacienteId);
      }
      return obtenerCita(id);
    },
  );

  app.post(
    '/citas/:id/confirmacion',
    { preHandler: [autenticar, requerirRoles([...ROLES_GESTION])] },
    async (request) => {
      const { id } = esquemaId.parse(request.params);
      const { duracionMin } = esquemaConfirmar.parse(request.body ?? {});
      return confirmarCita(id, { duracionMin, actor: request.actor! });
    },
  );

  app.post(
    '/citas/:id/reprogramacion',
    { preHandler: [autenticar, requerirRoles([...ROLES_AGENDA])] },
    async (request) => {
      const { id } = esquemaId.parse(request.params);
      const { horarioId } = esquemaReprogramar.parse(request.body);
      return reprogramarCita(id, horarioId, request.actor!);
    },
  );

  app.post(
    '/citas/:id/cancelacion',
    { preHandler: [autenticar, requerirRoles([...ROLES_CANCELAR_CITA])] },
    async (request) => {
      const { id } = esquemaId.parse(request.params);
      const actor = request.actor!;
      if (actor.rol === 'paciente') {
        const pacienteId = await obtenerPacienteIdDeCuenta(actor.cuentaId);
        return cancelarCita(id, actor, pacienteId);
      }
      return cancelarCita(id, actor);
    },
  );

  app.post(
    '/citas/:id/cancelacion/deshacer',
    { preHandler: [autenticar, requerirRoles([...ROLES_GESTION])] },
    async (request) => {
      const { id } = esquemaId.parse(request.params);
      return deshacerCancelacion(id, { actor: request.actor! });
    },
  );

  app.post(
    '/citas/:id/atencion',
    { preHandler: [autenticar, requerirRoles([...ROLES_AGENDA])] },
    async (request) => {
      const { id } = esquemaId.parse(request.params);
      return iniciarAtencion(id);
    },
  );

  app.post(
    '/citas/:id/finalizacion',
    { preHandler: [autenticar, requerirRoles([...ROLES_AGENDA])] },
    async (request) => {
      const { id } = esquemaId.parse(request.params);
      return finalizarAtencion(id);
    },
  );
}
