import type { DbOrTx, DbTx } from '../../../shared/db/transaction.js';
import { db } from '../../../prisma/db.js';
import { escaparPatronLike, type PerfilPaciente } from '../domain/validaciones.js';

type FilaPaciente = { id: string; nombre: string; apellido: string; celular: string; creadoEn: Date };

function aPerfil(fila: FilaPaciente): PerfilPaciente {
  const nombre = fila.nombre;
  const apellido = fila.apellido ?? '';
  return {
    id: fila.id,
    nombre,
    apellido,
    nombreCompleto: [nombre, apellido].filter((p) => p && p.trim().length > 0).join(' '),
    celular: fila.celular,
    creadoEn: fila.creadoEn,
  };
}

export async function insertarPaciente(
  tx: DbTx,
  datos: { id: string; nombre: string; apellido: string; nombreBusqueda: string; celular: string; creadoEn: Date },
): Promise<PerfilPaciente> {
  const fila = await (tx as any).orm.public.Paciente.create({
    id: datos.id,
    nombre: datos.nombre,
    apellido: datos.apellido,
    nombreBusqueda: datos.nombreBusqueda,
    celular: datos.celular,
    creadoEn: datos.creadoEn,
  }) as FilaPaciente;
  return aPerfil(fila);
}

export async function buscarPacientePorId(
  id: string,
  executor: DbOrTx = db,
): Promise<PerfilPaciente | null> {
  const fila = await (executor as any).orm.public.Paciente.first({ id }) as FilaPaciente | null;
  return fila ? aPerfil(fila) : null;
}

export async function actualizarPacientePorId(
  id: string,
  datos: { nombre?: string; apellido?: string; nombreBusqueda?: string; celular?: string },
  executor: DbOrTx = db,
): Promise<PerfilPaciente | null> {
  const fila = await (executor as any).orm.public.Paciente.where({ id }).update(datos) as FilaPaciente | null;
  return fila ? aPerfil(fila) : null;
}

export async function buscarPacientesRepo(consulta: string | undefined): Promise<PerfilPaciente[]> {
  const texto = (consulta ?? '').trim();
  if (texto.length === 0) {
    const filas = await (db as any).orm.public.Paciente
      .orderBy((p: any) => p.creadoEn.desc())
      .limit(20)
      .all() as FilaPaciente[];
    return filas.map(aPerfil);
  }

  const patron = `%${escaparPatronLike(texto)}%`;
  // Búsqueda por nombreBusqueda (minúsculas/sin tildes) y por celular.
  // nombreBusqueda puede no existir en esquemas viejos; fallback a nombre.
  const sql = (db as any).raw.sql`
    SELECT "id", "nombre", "apellido", "celular", "creadoEn"
    FROM "public"."Paciente"
    WHERE "nombreBusqueda" ILIKE ${patron} ESCAPE '\\'
       OR "nombre" ILIKE ${patron} ESCAPE '\\'
       OR "apellido" ILIKE ${patron} ESCAPE '\\'
       OR "celular" ILIKE ${patron} ESCAPE '\\'
    ORDER BY "nombre" ASC
    LIMIT 20
  `.returnsRow({
    id: 'pg/text@1', nombre: 'pg/text@1', apellido: 'pg/text@1', celular: 'pg/text@1', creadoEn: 'pg/timestamptz-date@1',
  }).build();
  const filas = await (db as any).query(sql) as FilaPaciente[];
  return filas.map(aPerfil);
}
