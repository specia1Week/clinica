import type { FastifyInstance, FastifyReply } from 'fastify';
import { z } from 'zod';
import { env } from '../../../config/env.js';
import { errores } from '../../../shared/errors/app-error.js';
import {
  esquemaApellido,
  esquemaCelularBoliviano,
  esquemaCorreo,
  esquemaContrasena,
  esquemaNombre,
} from '../../pacientes/index.js';
import {
  cerrarSesion,
  crearCuentaPersonal,
  iniciarSesion,
  obtenerPerfilAutenticado,
  refrescarSesion,
  registrarPaciente,
} from '../application/auth-service.js';
import { NOMBRE_COOKIE_REFRESCO, ROLES_PERSONAL } from '../domain/tipos.js';
import { autenticar, requerirRoles } from './guards.js';

const esquemaRegistro = z.object({
  nombre: esquemaNombre,
  apellido: esquemaApellido,
  celular: esquemaCelularBoliviano,
  correo: esquemaCorreo,
  contrasena: esquemaContrasena,
});

const esquemaLogin = z.object({
  correo: z.string({ error: 'El correo es obligatorio' }).trim().min(1, 'Escribe tu correo electrónico.').email('Escribe un correo válido.'),
  contrasena: z.string({ error: 'La contraseña es obligatoria' }).min(1, 'Escribe tu contraseña.'),
});

const esquemaPersonal = z.object({
  correo: esquemaCorreo,
  contrasena: esquemaContrasena,
  rol: z.enum(ROLES_PERSONAL, { error: 'Rol de personal inválido' }),
});

function opcionesCookieRefresco(expiraEn?: Date) {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE === 'true',
    sameSite: 'strict' as const,
    path: '/auth',
    ...(expiraEn ? { expires: expiraEn } : {}),
  };
}

function fijarCookieRefresco(reply: FastifyReply, token: string, expiraEn: Date): void {
  void reply.setCookie(NOMBRE_COOKIE_REFRESCO, token, opcionesCookieRefresco(expiraEn));
}

function limpiarCookieRefresco(reply: FastifyReply): void {
  void reply.clearCookie(NOMBRE_COOKIE_REFRESCO, opcionesCookieRefresco());
}

export async function registrarRutasAuth(app: FastifyInstance): Promise<void> {
  app.post(
    '/auth/registro',
    {
      config: {
        rateLimit: {
          max: 20,
          timeWindow: '1 minute',
        },
      },
    },
    async (request, reply) => {
      const datos = esquemaRegistro.parse(request.body);
      const sesion = await registrarPaciente(datos);
      fijarCookieRefresco(reply, sesion.refreshToken, sesion.refreshExpiraEn);
      return reply.status(201).send({
        accessToken: sesion.accessToken,
        expiresIn: sesion.expiresIn,
        usuario: sesion.usuario,
      });
    },
  );

  app.post(
    '/auth/sesiones',
    {
      config: {
        rateLimit: {
          max: 60,
          timeWindow: '1 minute',
        },
      },
    },
    async (request, reply) => {
      const datos = esquemaLogin.parse(request.body);
      const sesion = await iniciarSesion(datos, request.ip);
      fijarCookieRefresco(reply, sesion.refreshToken, sesion.refreshExpiraEn);
      return reply.status(200).send({
        accessToken: sesion.accessToken,
        expiresIn: sesion.expiresIn,
        usuario: sesion.usuario,
      });
    },
  );

  app.post('/auth/refresco', async (request, reply) => {
    const xRequestedWith = request.headers['x-requested-with'];
    if (typeof xRequestedWith !== 'string' || xRequestedWith.trim().length === 0) {
      throw errores.cabeceraRequerida('X-Requested-With');
    }

    const tokenCookie = request.cookies[NOMBRE_COOKIE_REFRESCO];
    if (!tokenCookie) {
      throw errores.noAutenticado();
    }

    try {
      const sesion = await refrescarSesion(tokenCookie);
      fijarCookieRefresco(reply, sesion.refreshToken, sesion.refreshExpiraEn);
      return reply.status(200).send({
        accessToken: sesion.accessToken,
        expiresIn: sesion.expiresIn,
        usuario: sesion.usuario,
      });
    } catch (error) {
      limpiarCookieRefresco(reply);
      throw error;
    }
  });

  app.post('/auth/cierre', async (request, reply) => {
    const tokenCookie = request.cookies[NOMBRE_COOKIE_REFRESCO];
    await cerrarSesion(tokenCookie);
    limpiarCookieRefresco(reply);
    return reply.status(200).send({ ok: true });
  });

  app.get('/auth/yo', { preHandler: [autenticar] }, async (request) => {
    if (!request.actor) {
      throw errores.noAutenticado();
    }
    return obtenerPerfilAutenticado(request.actor);
  });

  app.post(
    '/auth/personal',
    { preHandler: [autenticar, requerirRoles(['admin'])] },
    async (request, reply) => {
      const datos = esquemaPersonal.parse(request.body);
      const cuenta = await crearCuentaPersonal(datos);
      return reply.status(201).send(cuenta);
    },
  );
}
