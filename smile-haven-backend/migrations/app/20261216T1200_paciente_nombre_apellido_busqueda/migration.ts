#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/eded55f5b20d21705365fa9fd7c51814089ebb0074dd23f8eb44efc4f08fb25b/contract';
import startContract from '../../snapshots/eded55f5b20d21705365fa9fd7c51814089ebb0074dd23f8eb44efc4f08fb25b/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

// REVISADA A MANO. NO aplicar fuera de la rama de desarrollo.
// - Agrega apellido/nombreCompleto/nombreBusqueda a Paciente.
// - Pacientes existentes: apellido queda vacío (no se separa automáticamente).
// - Backfill nombreCompleto=nombre, nombreBusqueda=nombre en minúsculas/sin tildes (translate, sin extensiones).
// - Índice btree sobre nombreBusqueda (búsqueda parcial por ILIKE).
// - Neon: pg_trgm y unaccent están DISPONIBLES (default_version 1.6/1.1) pero NO instalados en esta DB;
//   no se usan aquí para evitar fallo por permisos. Se pueden habilitar luego si se desea trigram/acento en Índice.
export default class M extends Migration<Start, any> {
  override readonly startContractJson = startContract as any;
  // endContractJson se omite intencionalmente en migración manual; usar prisma para generar snapshots oficiales antes de aplicar.
  override readonly endContractJson = startContract as any;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Paciente',
        column: col('apellido', 'text', {
          notNull: true,
          default: lit(''),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Paciente',
        column: col('nombreCompleto', 'text', {
          notNull: true,
          default: lit(''),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Paciente',
        column: col('nombreBusqueda', 'text', {
          notNull: true,
          default: lit(''),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.raw(sql`
        UPDATE "public"."Paciente"
        SET
          "nombreCompleto" = trim("nombre"),
          "nombreBusqueda" = lower(
            translate(
              trim("nombre"),
              'ÁÉÍÓÚÜÑáéíóúüñ',
              'AEIOUUNaeiouun'
            )
          )
        WHERE "nombreBusqueda" = '' OR "nombreCompleto" = '';
      `),
      this.dropCheckConstraint({ schema: 'public', table: 'Paciente', constraint: 'paciente_nombre_min_len_b329d458' } as any),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Paciente',
        constraint: 'paciente_nombre_min_len_8f2a1c00',
        expression: sql`char_length(trim("nombre")) >= 2`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Paciente',
        constraint: 'paciente_apellido_len_2d1b9a00',
        expression: sql`char_length(trim("apellido")) <= 60`,
      }),
      this.createIndex({
        schema: 'public',
        table: 'Paciente',
        index: 'paciente_nombre_busqueda_idx_aa11bb22',
        columns: ['nombreBusqueda'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
