import type { PostgresTransactionContext } from '@prisma/orm-postgres/runtime';
import type { Contract } from '../../prisma/contract.d.js';
import { db, type DbClient } from '../../prisma/db.js';
import { logger } from '../logging/logger.js';

export type DbTx = PostgresTransactionContext<Contract>;
export type DbOrTx = DbClient | DbTx;
export { db, type DbClient };

/**
 * Ejecuta una unidad de trabajo dentro de una transacción de PostgreSQL.
 */
export async function conTransaccion<T>(fn: (tx: DbTx) => Promise<T>): Promise<T> {
  return db.transaction(fn);
}

/**
 * Ejecuta una tarea periódica solo si se obtiene el bloqueo asesor transaccional en Postgres.
 * Garantiza que dos instancias del scheduler no ejecuten la misma tarea a la vez.
 */
export async function conBloqueoAsesor<T>(
  claveBloqueo: number,
  fn: (tx: DbTx) => Promise<T>,
): Promise<{ ejecutado: true; resultado: T } | { ejecutado: false }> {
  return conTransaccion(async (tx) => {
    const plan = tx.raw.sql`SELECT pg_try_advisory_xact_lock(${claveBloqueo}) AS adquirido`
      .returnsRow({ adquirido: 'pg/bool@1' })
      .build();
    const filas = await tx.query(plan);
    if (!filas[0]?.adquirido) {
      return { ejecutado: false };
    }
    const resultado = await fn(tx);
    return { ejecutado: true, resultado };
  });
}

/**
 * Comprueba conectividad real con PostgreSQL (SELECT 1).
 */
export async function verificarConexionDb(): Promise<boolean> {
  try {
    const plan = db.raw.sql`SELECT 1 AS ok`.returnsRow({ ok: 'pg/int4@1' }).build();
    await db.query(plan);
    return true;
  } catch (error) {
    logger.error({ err: error }, 'Fallo al verificar conexión a Postgres');
    return false;
  }
}

/**
 * Detecta violaciones de restricción única / índice único parcial de PostgreSQL (SQLSTATE 23505)
 * recorriendo la cadena de causas del error.
 */
export function esViolacionUnica(error: unknown, nombreObjetivo?: string): boolean {
  let actual: unknown = error;
  for (let profundidad = 0; profundidad < 5 && actual && typeof actual === 'object'; profundidad++) {
    const obj = actual as Record<string, unknown>;
    const code = typeof obj['code'] === 'string' ? obj['code'] : undefined;
    const sqlState = typeof obj['sqlState'] === 'string' ? obj['sqlState'] : undefined;
    const constraint = typeof obj['constraint'] === 'string' ? obj['constraint'] : undefined;
    const detail = typeof obj['detail'] === 'string' ? obj['detail'] : undefined;
    const message = typeof obj['message'] === 'string' ? obj['message'] : undefined;

    if (code === '23505' || sqlState === '23505') {
      if (!nombreObjetivo) return true;
      const texto = `${constraint ?? ''} ${detail ?? ''} ${message ?? ''}`;
      return texto.includes(nombreObjetivo);
    }

    if (message && /duplicate key value violates unique constraint/i.test(message)) {
      if (!nombreObjetivo) return true;
      const texto = `${constraint ?? ''} ${detail ?? ''} ${message}`;
      return texto.includes(nombreObjetivo);
    }

    actual = obj['cause'];
  }
  return false;
}
