#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/66a185cf9c5af6d9abdf30cff9c97a259a6a069e1881c88f29007248ca90293c/contract';
import startContract from '../../snapshots/66a185cf9c5af6d9abdf30cff9c97a259a6a069e1881c88f29007248ca90293c/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/eded55f5b20d21705365fa9fd7c51814089ebb0074dd23f8eb44efc4f08fb25b/contract';
import endContract from '../../snapshots/eded55f5b20d21705365fa9fd7c51814089ebb0074dd23f8eb44efc4f08fb25b/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Cita',
        column: col('atencionFinalizadaEn', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Cita',
        column: col('atencionIniciadaEn', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Cita',
        column: col('canceladaPorCuentaId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Notificacion',
        column: col('creadoEn', 'timestamptz(3)', {
          notNull: true,
          default: fn(sql`now()`),
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Notificacion',
        column: col('intentos', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Notificacion',
        column: col('proximoIntentoEn', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Notificacion',
        column: col('ultimoError', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Tratamiento',
        column: col('activo', 'bool', {
          notNull: true,
          default: lit(true),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Tratamiento',
        column: col('actualizadoEn', 'timestamptz(3)', {
          notNull: true,
          default: fn(sql`now()`),
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Tratamiento',
        column: col('actualizadoPorCuentaId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Tratamiento',
        constraint: 'tratamiento_duracion_valida_b329d458',
        expression: sql`"duracionMin" >= 15 AND "duracionMin" <= 240 AND "duracionMin" % 15 = 0`,
      }),
      this.createIndex({
        schema: 'public',
        table: 'Notificacion',
        index: 'Notificacion_citaId_creadoEn_idx_f0e8ca9f',
        columns: ['citaId', 'creadoEn'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Notificacion',
        index: 'Notificacion_estado_creadoEn_idx_75cf9596',
        columns: ['estado', 'creadoEn'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Tratamiento',
        index: 'tratamiento_nombre_activo_unique_d588ec2c',
        expression: sql`lower(trim("nombre"))`,
        extras: { where: sql`activo`, unique: true },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
