#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/8e07c32c1caa96dbd9bb972cd2ed4b8b678f196af1859d6924d75565dce5cd32/contract';
import endContract from '../../snapshots/8e07c32c1caa96dbd9bb972cd2ed4b8b678f196af1859d6924d75565dce5cd32/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'Cita',
        columns: [
          col('actualizadoEn', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('canceladaEn', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('codigo', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('confirmadaEn', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('creadoEn', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('estado', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('estadoPrevio', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('horarioId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('pacienteId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('recordatorioEnviadoEn', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('tratamientoId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'Cita_estadoPrevio_check_78de898b',
            sql`"estadoPrevio" IN ('por_confirmar', 'confirmada', 'atendiendo', 'completada', 'cancelada')`,
          ),
          checkExpression(
            'Cita_estado_check_919da091',
            sql`"estado" IN ('por_confirmar', 'confirmada', 'atendiendo', 'completada', 'cancelada')`,
          ),
          checkExpression('cita_codigo_formato_bd956f2e', sql`codigo ~ '^SHD-[A-Z0-9]{4}$'`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'ClaveIdempotencia',
        columns: [
          col('clave', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('creadaEn', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('estadoHttp', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('expiraEn', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('hashSolicitud', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('respuesta', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['clave'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Cuenta',
        columns: [
          col('contrasenaHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('correo', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('creadoEn', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('pacienteId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('rol', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('ultimoAcceso', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'Cuenta_rol_check_68e5350e',
            sql`"rol" IN ('paciente', 'recepcion', 'profesional', 'admin')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Dia',
        columns: [
          col('esReservable', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('fecha', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Horario',
        columns: [
          col('diaId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('horaInicio', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('profesionalId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Notificacion',
        columns: [
          col('celularDestino', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('citaId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('enviadoEn', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('estado', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('eventoId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('mensaje', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('tipo', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'Notificacion_estado_check_a88ac7f9',
            sql`"estado" IN ('pendiente', 'enviada', 'fallida')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Paciente',
        columns: [
          col('celular', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('creadoEn', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('nombre', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('paciente_celular_bo_83d15a5c', sql`celular ~ '^\\+591[67][0-9]{7}$'`),
          checkExpression('paciente_nombre_min_len_f20d937b', sql`char_length(trim(nombre)) >= 3`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Profesional',
        columns: [
          col('especialidad', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('nombre', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'ProfesionalTratamiento',
        columns: [
          col('profesionalId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('tratamientoId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['profesionalId', 'tratamientoId'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'TokenRefresco',
        columns: [
          col('creadoEn', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('cuentaId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('expiraEn', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('familiaExpiraEn', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('familiaId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('hash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('revocadoEn', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('usadoEn', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Tratamiento',
        columns: [
          col('duracionMin', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('nombre', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('tratamiento_duracion_positiva_306814ff', sql`"duracionMin" > 0`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'outbox_evento',
        columns: [
          col('creadoEn', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('intentos', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('payload', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('procesadoEn', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('proximoIntentoEn', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('tipo', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('ultimoError', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Cita',
        constraint: 'Cita_codigo_key',
        columns: ['codigo'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Cuenta',
        constraint: 'Cuenta_correo_key',
        columns: ['correo'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Cuenta',
        constraint: 'Cuenta_pacienteId_key',
        columns: ['pacienteId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Dia',
        constraint: 'Dia_fecha_key',
        columns: ['fecha'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Horario',
        constraint: 'Horario_diaId_profesionalId_horaInicio_key',
        columns: ['diaId', 'profesionalId', 'horaInicio'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Notificacion',
        constraint: 'Notificacion_eventoId_key',
        columns: ['eventoId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'TokenRefresco',
        constraint: 'TokenRefresco_hash_key',
        columns: ['hash'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Cita',
        index: 'Cita_horarioId_idx_c9e4c1b4',
        columns: ['horarioId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Cita',
        index: 'Cita_pacienteId_idx_8734dc3f',
        columns: ['pacienteId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Cita',
        index: 'Cita_tratamientoId_idx_4dc4b0f4',
        columns: ['tratamientoId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Cita',
        index: 'cita_horario_activo_unique_75b6c100',
        columns: ['horarioId'],
        extras: { where: sql`estado <> 'cancelada'`, unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'Horario',
        index: 'Horario_diaId_idx_6a12069c',
        columns: ['diaId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Horario',
        index: 'Horario_profesionalId_idx_33fada25',
        columns: ['profesionalId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Notificacion',
        index: 'Notificacion_citaId_idx_27713352',
        columns: ['citaId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ProfesionalTratamiento',
        index: 'ProfesionalTratamiento_profesionalId_idx_33fada25',
        columns: ['profesionalId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ProfesionalTratamiento',
        index: 'ProfesionalTratamiento_tratamientoId_idx_4dc4b0f4',
        columns: ['tratamientoId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'TokenRefresco',
        index: 'TokenRefresco_cuentaId_idx_e2573e1d',
        columns: ['cuentaId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'TokenRefresco',
        index: 'TokenRefresco_familiaId_idx_1cb08255',
        columns: ['familiaId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'outbox_evento',
        index: 'outbox_pendientes_idx_898dcfa0',
        columns: ['procesadoEn', 'proximoIntentoEn', 'creadoEn'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Cita',
        foreignKey: {
          name: 'Cita_horarioId_fkey',
          columns: ['horarioId'],
          references: { schema: 'public', table: 'Horario', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Cita',
        foreignKey: {
          name: 'Cita_pacienteId_fkey',
          columns: ['pacienteId'],
          references: { schema: 'public', table: 'Paciente', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Cita',
        foreignKey: {
          name: 'Cita_tratamientoId_fkey',
          columns: ['tratamientoId'],
          references: { schema: 'public', table: 'Tratamiento', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Cuenta',
        foreignKey: {
          name: 'Cuenta_pacienteId_fkey',
          columns: ['pacienteId'],
          references: { schema: 'public', table: 'Paciente', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Horario',
        foreignKey: {
          name: 'Horario_diaId_fkey',
          columns: ['diaId'],
          references: { schema: 'public', table: 'Dia', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Horario',
        foreignKey: {
          name: 'Horario_profesionalId_fkey',
          columns: ['profesionalId'],
          references: { schema: 'public', table: 'Profesional', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Notificacion',
        foreignKey: {
          name: 'Notificacion_citaId_fkey',
          columns: ['citaId'],
          references: { schema: 'public', table: 'Cita', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ProfesionalTratamiento',
        foreignKey: {
          name: 'ProfesionalTratamiento_profesionalId_fkey',
          columns: ['profesionalId'],
          references: { schema: 'public', table: 'Profesional', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ProfesionalTratamiento',
        foreignKey: {
          name: 'ProfesionalTratamiento_tratamientoId_fkey',
          columns: ['tratamientoId'],
          references: { schema: 'public', table: 'Tratamiento', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'TokenRefresco',
        foreignKey: {
          name: 'TokenRefresco_cuentaId_fkey',
          columns: ['cuentaId'],
          references: { schema: 'public', table: 'Cuenta', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
