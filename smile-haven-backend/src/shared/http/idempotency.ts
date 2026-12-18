import { createHash } from 'node:crypto';
import type { FastifyRequest } from 'fastify';
import { conTransaccion, esViolacionUnica, type DbTx } from '../db/transaction.js';
import { db } from '../../prisma/db.js';
import { errores } from '../errors/app-error.js';
import { ahoraUtc } from '../time/utc.js';

const CLAVE_MAX_LEN = 128;

export function leerClaveIdempotencia(request: FastifyRequest): string {
  const raw = request.headers['idempotency-key'];
  if (typeof raw !== 'string') {
    throw errores.idempotencyKeyRequerida();
  }
  const clave = raw.trim();
  if (clave.length === 0 || clave.length > CLAVE_MAX_LEN) {
    throw errores.idempotencyKeyRequerida();
  }
  return clave;
}

function serializarCanonico(valor: unknown): string {
  if (valor === null || valor === undefined) return 'null';
  if (typeof valor !== 'object') return JSON.stringify(valor);
  if (Array.isArray(valor)) {
    return `[${valor.map((item) => serializarCanonico(item)).join(',')}]`;
  }
  const entradas = Object.entries(valor as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const cuerpo = entradas
    .map(([k, v]) => `${JSON.stringify(k)}:${serializarCanonico(v)}`)
    .join(',');
  return `{${cuerpo}}`;
}

export function calcularHashSolicitud(partes: {
  metodo: string;
  ruta: string;
  actorId?: string | undefined;
  cuerpo: unknown;
}): string {
  const canonico = serializarCanonico({
    metodo: partes.metodo.toUpperCase(),
    ruta: partes.ruta,
    actorId: partes.actorId ?? null,
    cuerpo: partes.cuerpo ?? null,
  });
  return createHash('sha256').update(canonico).digest('hex');
}

export interface ResultadoIdempotente<T> {
  statusCode: number;
  body: T;
  replayed: boolean;
}

export async function ejecutarConIdempotencia<T>(params: {
  claveScope: string;
  hashSolicitud: string;
  ttlSegundos?: number;
  ejecutar: (tx: DbTx) => Promise<{ statusCode: number; body: T }>;
}): Promise<ResultadoIdempotente<T>> {
  const ahora = ahoraUtc();
  const ttlMs = (params.ttlSegundos ?? 24 * 60 * 60) * 1000;

  const existente = await db.orm.public.ClaveIdempotencia.first({ clave: params.claveScope });
  if (existente && existente.expiraEn.getTime() > ahora.getTime()) {
    if (existente.hashSolicitud !== params.hashSolicitud) {
      throw errores.claveIdempotenciaEnConflicto();
    }
    return {
      statusCode: existente.estadoHttp,
      body: JSON.parse(existente.respuesta) as T,
      replayed: true,
    };
  }

  try {
    const resultado = await conTransaccion(async (tx) => {
      if (existente && existente.expiraEn.getTime() <= ahora.getTime()) {
        await tx.orm.public.ClaveIdempotencia
          .where({ clave: params.claveScope })
          .delete();
      }

      const salida = await params.ejecutar(tx);

      await tx.orm.public.ClaveIdempotencia.create({
        clave: params.claveScope,
        hashSolicitud: params.hashSolicitud,
        respuesta: JSON.stringify(salida.body),
        estadoHttp: salida.statusCode,
        creadaEn: ahora,
        expiraEn: new Date(ahora.getTime() + ttlMs),
      });

      return salida;
    });

    return {
      statusCode: resultado.statusCode,
      body: resultado.body,
      replayed: false,
    };
  } catch (error) {
    if (esViolacionUnica(error, 'ClaveIdempotencia')) {
      const concurrente = await db.orm.public.ClaveIdempotencia.first({
        clave: params.claveScope,
      });
      if (concurrente && concurrente.expiraEn.getTime() > ahoraUtc().getTime()) {
        if (concurrente.hashSolicitud !== params.hashSolicitud) {
          throw errores.claveIdempotenciaEnConflicto();
        }
        return {
          statusCode: concurrente.estadoHttp,
          body: JSON.parse(concurrente.respuesta) as T,
          replayed: true,
        };
      }
    }
    throw error;
  }
}
