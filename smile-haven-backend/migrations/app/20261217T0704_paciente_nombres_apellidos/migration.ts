#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/df22363adfeecae8839b10471558fa16ee701436bf6caeaca10bd86318a797a1/contract';
import endContract from '../../snapshots/df22363adfeecae8839b10471558fa16ee701436bf6caeaca10bd86318a797a1/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/eded55f5b20d21705365fa9fd7c51814089ebb0074dd23f8eb44efc4f08fb25b/contract';
import startContract from '../../snapshots/eded55f5b20d21705365fa9fd7c51814089ebb0074dd23f8eb44efc4f08fb25b/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropCheckConstraint({
        schema: 'public',
        table: 'Paciente',
        constraint: 'paciente_nombre_min_len_f20d937b',
      }),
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
        column: col('nombreBusqueda', 'text', {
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
      this.addCheckConstraint({
        schema: 'public',
        table: 'Paciente',
        constraint: 'paciente_apellido_len_dda10cf2',
        expression: sql`char_length(trim(apellido)) <= 60`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Paciente',
        constraint: 'paciente_nombre_min_len_9ee66ff5',
        expression: sql`char_length(trim(nombre)) >= 2`,
      }),
      this.createIndex({
        schema: 'public',
        table: 'Paciente',
        index: 'paciente_nombre_busqueda_idx_4242b232',
        expression: sql`"nombreBusqueda"`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
