import { db } from '../../../prisma/db.js';
import { errores } from '../../../shared/errors/app-error.js';
import { uuidv7 } from '../../../shared/ids/uuid.js';
import { esViolacionUnica } from '../../../shared/db/transaction.js';
import { validarDuracionMin } from '../../citas/domain/tiempos.js';

export interface TratamientoCatalogo {
  id: string;
  nombre: string;
  duracionMin: number;
  activo: boolean;
  actualizadoEn?: Date;
  actualizadoPorCuentaId?: string | null;
}

export interface ProfesionalCatalogo {
  id: string;
  nombre: string;
  especialidad: string;
  tratamientos: string[];
}

function nombreNormalizado(nombre: string): string {
  return nombre.trim().replace(/\s+/g, ' ');
}

function exigirDuracion(duracionMin: number): void {
  if (!validarDuracionMin(duracionMin)) throw errores.duracionInvalida();
}

function esConflictoNombre(error: unknown): boolean {
  return esViolacionUnica(error) && /tratamiento_nombre_activo_unique/i.test(String(error));
}

export async function listarTratamientos(opciones?: { incluirInactivos?: boolean }): Promise<TratamientoCatalogo[]> {
  const base = db.orm.public.Tratamiento
    .select('id', 'nombre', 'duracionMin', 'activo', 'actualizadoEn', 'actualizadoPorCuentaId')
    .orderBy((t) => t.nombre.asc());
  if (opciones?.incluirInactivos) return base.all();
  return base.where({ activo: true }).all();
}

export async function listarProfesionales(
  tratamientoId?: string,
): Promise<ProfesionalCatalogo[]> {
  const [profesionales, asignaciones] = await Promise.all([
    db.orm.public.Profesional
      .select('id', 'nombre', 'especialidad')
      .orderBy((p) => p.nombre.asc())
      .all(),
    db.orm.public.ProfesionalTratamiento.all(),
  ]);

  const tratamientosPorProfesional = new Map<string, string[]>();
  for (const asignacion of asignaciones) {
    const actuales = tratamientosPorProfesional.get(asignacion.profesionalId) ?? [];
    actuales.push(asignacion.tratamientoId);
    tratamientosPorProfesional.set(asignacion.profesionalId, actuales);
  }

  return profesionales
    .map((profesional) => ({
      ...profesional,
      tratamientos: tratamientosPorProfesional.get(profesional.id) ?? [],
    }))
    .filter(
      (profesional) =>
        !tratamientoId || profesional.tratamientos.includes(tratamientoId),
    );
}

export async function crearTratamiento(entrada: { nombre: string; duracionMin: number; actorCuentaId: string }) {
  const nombre = nombreNormalizado(entrada.nombre);
  if (nombre.length < 2) throw errores.validacion('El nombre del tratamiento es obligatorio');
  exigirDuracion(entrada.duracionMin);
  try {
    return await db.orm.public.Tratamiento.create({
      id: uuidv7(),
      nombre,
      duracionMin: entrada.duracionMin,
      activo: true,
      actualizadoPorCuentaId: entrada.actorCuentaId,
    });
  } catch (error) {
    if (esConflictoNombre(error)) throw errores.tratamientoNombreDuplicado();
    throw error;
  }
}

export async function actualizarTratamiento(
  id: string,
  entrada: { nombre?: string; duracionMin?: number; activo?: boolean; actorCuentaId: string },
) {
  const actual = await db.orm.public.Tratamiento.where({ id }).first();
  if (!actual) throw errores.noEncontrado('El tratamiento no existe');

  const datos: { nombre?: string; duracionMin?: number; activo?: boolean; actualizadoPorCuentaId: string } = {
    actualizadoPorCuentaId: entrada.actorCuentaId,
  };
  if (entrada.nombre !== undefined) {
    const nombre = nombreNormalizado(entrada.nombre);
    if (nombre.length < 2) throw errores.validacion('El nombre del tratamiento es obligatorio');
    datos.nombre = nombre;
  }
  if (entrada.duracionMin !== undefined) {
    exigirDuracion(entrada.duracionMin);
    datos.duracionMin = entrada.duracionMin;
  }
  if (entrada.activo !== undefined) datos.activo = entrada.activo;

  try {
    await db.orm.public.Tratamiento.where({ id }).update(datos);
  } catch (error) {
    if (esConflictoNombre(error)) throw errores.tratamientoNombreDuplicado();
    throw error;
  }

  const actualizado = await db.orm.public.Tratamiento.where({ id }).first();
  if (!actualizado) throw errores.noEncontrado('El tratamiento no existe');
  return actualizado;
}
