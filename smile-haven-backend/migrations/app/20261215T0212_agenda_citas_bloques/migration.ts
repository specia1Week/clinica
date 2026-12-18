#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/66a185cf9c5af6d9abdf30cff9c97a259a6a069e1881c88f29007248ca90293c/contract';
import endContract from '../../snapshots/66a185cf9c5af6d9abdf30cff9c97a259a6a069e1881c88f29007248ca90293c/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/8e07c32c1caa96dbd9bb972cd2ed4b8b678f196af1859d6924d75565dce5cd32/contract';
import startContract from '../../snapshots/8e07c32c1caa96dbd9bb972cd2ed4b8b678f196af1859d6924d75565dce5cd32/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({
        schema: 'public',
        table: 'Cita',
        constraint: 'Cita_horarioId_fkey',
        kind: 'foreignKey',
      }),
      this.createTable({
        schema: 'public',
        table: 'CitaBloque',
        columns: [
          col('activo', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('citaId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('inicio', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('profesionalId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['citaId', 'inicio'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'Cita',
        column: col('duracionMin', 'int4', {
          notNull: true,
          default: lit(45),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'Cita',
        column: 'inicioEn',
        type: 'timestamptz(3)',
      }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'Cita',
        column: 'profesionalId',
        type: 'text',
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Cita',
        constraint: 'cita_duracion_valida_b329d458',
        expression: sql`"duracionMin" >= 15 AND "duracionMin" <= 240 AND "duracionMin" % 15 = 0`,
      }),
      this.addUnique({
        schema: 'public',
        table: 'Cita',
        constraint: 'Cita_id_profesionalId_key',
        columns: ['id', 'profesionalId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Horario',
        constraint: 'Horario_id_profesionalId_horaInicio_key',
        columns: ['id', 'profesionalId', 'horaInicio'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Cita',
        index: 'Cita_horarioId_profesionalId_inicioEn_idx_f20df000',
        columns: ['horarioId', 'profesionalId', 'inicioEn'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Cita',
        index: 'Cita_inicioEn_idx_703d5667',
        columns: ['inicioEn'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Cita',
        index: 'Cita_profesionalId_idx_33fada25',
        columns: ['profesionalId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Cita',
        index: 'Cita_profesionalId_inicioEn_idx_663bf311',
        columns: ['profesionalId', 'inicioEn'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CitaBloque',
        index: 'CitaBloque_citaId_profesionalId_idx_59ad6692',
        columns: ['citaId', 'profesionalId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CitaBloque',
        index: 'CitaBloque_inicio_idx_01dc9c11',
        columns: ['inicio'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CitaBloque',
        index: 'CitaBloque_profesionalId_idx_33fada25',
        columns: ['profesionalId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CitaBloque',
        index: 'cita_bloque_activo_unique_4d644d78',
        columns: ['profesionalId', 'inicio'],
        extras: { where: sql`activo`, unique: true },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Cita',
        foreignKey: {
          name: 'Cita_horarioId_profesionalId_inicioEn_fkey',
          columns: ['horarioId', 'profesionalId', 'inicioEn'],
          references: {
            schema: 'public',
            table: 'Horario',
            columns: ['id', 'profesionalId', 'horaInicio'],
          },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Cita',
        foreignKey: {
          name: 'Cita_profesionalId_fkey',
          columns: ['profesionalId'],
          references: { schema: 'public', table: 'Profesional', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CitaBloque',
        foreignKey: {
          name: 'CitaBloque_citaId_profesionalId_fkey',
          columns: ['citaId', 'profesionalId'],
          references: { schema: 'public', table: 'Cita', columns: ['id', 'profesionalId'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CitaBloque',
        foreignKey: {
          name: 'CitaBloque_profesionalId_fkey',
          columns: ['profesionalId'],
          references: { schema: 'public', table: 'Profesional', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
