/**
 * Datos semilla de Smile Haven Dental.
 *
 * Ejecutar con: npm run db:seed
 * Es idempotente: si un registro ya existe (por nombre, fecha o correo) no se duplica.
 *
 * Contraseáas de las cuentas de personal: OBLIGATORIAS, sin valores por defecto.
 *   SEED_RECEPCION_PASSWORD
 *   SEED_ADMIN_PASSWORD
 * Si falta alguna, el seed falla con un mensaje claro.
 */
import 'dotenv/config';
import { hashearContrasena } from '../../src/modules/auth/infra/password.js';
import { db } from '../../src/prisma/db.js';
import { uuidv7 } from '../../src/shared/ids/uuid.js';
import { aHoraBolivia, fechaDiaUtc, sumarDias } from '../../src/shared/time/utc.js';

const DIAS_A_GENERAR = 21;
const DURACION_BLOQUE_MIN = 45;
const BLOQUES_MANANA = { desdeHora: 8, desdeMinuto: 0, hastaHora: 12, hastaMinuto: 0 };
const BLOQUES_TARDE = { desdeHora: 14, desdeMinuto: 0, hastaHora: 18, hastaMinuto: 0 };

interface TratamientoSemilla {
  nombre: string;
  duracionMin: number;
  profesionales: string[];
}

const TRATAMIENTOS: TratamientoSemilla[] = [
  { nombre: 'Consulta de valoración', duracionMin: 30, profesionales: ['Dra. Valeria Quispe', 'Dr. Mateo Rojas', 'Dra. Camila Fernández'] },
  { nombre: 'Limpieza dental', duracionMin: 45, profesionales: ['Dra. Valeria Quispe', 'Dr. Mateo Rojas'] },
  { nombre: 'Resina compuesta', duracionMin: 45, profesionales: ['Dra. Valeria Quispe', 'Dra. Camila Fernández'] },
  { nombre: 'Blanqueamiento dental', duracionMin: 60, profesionales: ['Dra. Valeria Quispe'] },
  { nombre: 'Ortodoncia (control)', duracionMin: 45, profesionales: ['Dr. Mateo Rojas'] },
  { nombre: 'Endodoncia', duracionMin: 60, profesionales: ['Dra. Camila Fernández'] },
  { nombre: 'Extracción simple', duracionMin: 30, profesionales: ['Dra. Camila Fernández'] },
];

const PROFESIONALES: { nombre: string; especialidad: string }[] = [
  { nombre: 'Dra. Valeria Quispe', especialidad: 'Odontología general' },
  { nombre: 'Dr. Mateo Rojas', especialidad: 'Ortodoncia' },
  { nombre: 'Dra. Camila Fernández', especialidad: 'Endodoncia' },
];

function contrasenaObligatoria(nombreVariable: string): string {
  const valor = process.env[nombreVariable];
  if (!valor || valor.trim().length === 0) {
    throw new Error(
      `Falta la variable de entorno ${nombreVariable}. El seed no tiene contraseñas por defecto: define una contraseña fuerte antes de ejecutarlo.`,
    );
  }
  return valor;
}

const CUENTAS_PERSONAL: { correo: string; rol: 'recepcion' | 'admin'; contrasena: string }[] = [
  {
    correo: 'recepcion@smilehaven.bo',
    rol: 'recepcion',
    contrasena: contrasenaObligatoria('SEED_RECEPCION_PASSWORD'),
  },
  {
    correo: 'admin@smilehaven.bo',
    rol: 'admin',
    contrasena: contrasenaObligatoria('SEED_ADMIN_PASSWORD'),
  },
];

function horaBoliviaAUtc(diaIso: string, hora: number, minuto: number): Date {
  const [anio, mes, dia] = diaIso.split('-').map(Number) as [number, number, number];
  // Bolivia es UTC-4 todo el año, sin horario de verano.
  return new Date(Date.UTC(anio, mes - 1, dia, hora + 4, minuto, 0, 0));
}

function minutosDelDia(hora: number, minuto: number): number {
  return hora * 60 + minuto;
}

function* bloquesDelDia(
  diaIso: string,
  rango: { desdeHora: number; desdeMinuto: number; hastaHora: number; hastaMinuto: number },
): Generator<Date> {
  const fin = minutosDelDia(rango.hastaHora, rango.hastaMinuto);
  for (
    let cursor = minutosDelDia(rango.desdeHora, rango.desdeMinuto);
    cursor + DURACION_BLOQUE_MIN <= fin;
    cursor += DURACION_BLOQUE_MIN
  ) {
    yield horaBoliviaAUtc(diaIso, Math.floor(cursor / 60), cursor % 60);
  }
}

async function sembrarCatalogo(): Promise<Map<string, string>> {
  const idsTratamientos = new Map<string, string>();

  for (const item of TRATAMIENTOS) {
    const existente = await db.orm.public.Tratamiento.first({ nombre: item.nombre });
    const id = existente?.id ?? uuidv7();
    if (!existente) {
      await db.orm.public.Tratamiento.create({ id, nombre: item.nombre, duracionMin: item.duracionMin });
      console.log(`  + tratamiento: ${item.nombre}`);
    }
    idsTratamientos.set(item.nombre, id);
  }

  const idsProfesionales = new Map<string, string>();
  for (const item of PROFESIONALES) {
    const existente = await db.orm.public.Profesional.first({ nombre: item.nombre });
    const id = existente?.id ?? uuidv7();
    if (!existente) {
      await db.orm.public.Profesional.create({ id, nombre: item.nombre, especialidad: item.especialidad });
      console.log(`  + profesional: ${item.nombre}`);
    }
    idsProfesionales.set(item.nombre, id);
  }

  for (const item of TRATAMIENTOS) {
    const tratamientoId = idsTratamientos.get(item.nombre)!;
    for (const nombreProfesional of item.profesionales) {
      const profesionalId = idsProfesionales.get(nombreProfesional)!;
      const existente = await db.orm.public.ProfesionalTratamiento.first({ profesionalId, tratamientoId });
      if (!existente) {
        await db.orm.public.ProfesionalTratamiento.create({ profesionalId, tratamientoId });
      }
    }
  }

  return idsProfesionales;
}

async function sembrarAgenda(idsProfesionales: Map<string, string>): Promise<void> {
  const hoy = aHoraBolivia(new Date()).fecha;
  const base = fechaDiaUtc(hoy);
  if (!base) throw new Error(`Fecha de hoy inválida: ${hoy}`);

  for (let indice = 0; indice < DIAS_A_GENERAR; indice++) {
    const fecha = sumarDias(base, indice);
    const diaIso = fecha.toISOString().slice(0, 10);
    const diaSemana = fecha.getUTCDay();
    const esReservable = diaSemana !== 0; // domingo cerrado

    let dia = await db.orm.public.Dia.first({ fecha });
    if (!dia) {
      dia = await db.orm.public.Dia.create({ id: uuidv7(), fecha, esReservable });
      console.log(`  + día: ${diaIso} (${esReservable ? 'reservable' : 'cerrado'})`);
    } else if (dia.esReservable !== esReservable) {
      await db.orm.public.Dia.where({ id: dia.id }).update({ esReservable });
    }

    if (!esReservable) continue;

    for (const profesionalId of idsProfesionales.values()) {
      for (const bloque of [BLOQUES_MANANA, BLOQUES_TARDE]) {
        for (const horaInicio of bloquesDelDia(diaIso, bloque)) {
          const existente = await db.orm.public.Horario.first({ diaId: dia.id, profesionalId, horaInicio });
          if (!existente) {
            await db.orm.public.Horario.create({ id: uuidv7(), diaId: dia.id, profesionalId, horaInicio });
          }
        }
      }
    }
  }
}

async function sembrarCuentasPersonal(): Promise<void> {
  for (const cuenta of CUENTAS_PERSONAL) {
    const existente = await db.orm.public.Cuenta.first({ correo: cuenta.correo });
    if (existente) {
      console.log(`  = cuenta existente: ${cuenta.correo} (${existente.rol})`);
      continue;
    }

    await db.orm.public.Cuenta.create({
      id: uuidv7(),
      pacienteId: null,
      correo: cuenta.correo,
      contrasenaHash: await hashearContrasena(cuenta.contrasena),
      rol: cuenta.rol,
      creadoEn: new Date(),
    });
    console.log(`  + cuenta: ${cuenta.correo} (${cuenta.rol})`);
  }
}

async function main(): Promise<void> {
  if (process.env['NODE_ENV'] !== 'development') {
    throw new Error('Los seeds con contraseñas conocidas solo se ejecutan en NODE_ENV=development.');
  }
  if (!process.env['DATABASE_URL']) {
    throw new Error('Falta DATABASE_URL. Configúrala en .env antes de sembrar.');
  }

  console.log('Sembrando catálogo (tratamientos, profesionales)...');
  const idsProfesionales = await sembrarCatalogo();

  console.log('Sembrando días y horarios...');
  await sembrarAgenda(idsProfesionales);

  console.log('Sembrando cuentas de personal...');
  await sembrarCuentasPersonal();

  console.log('\nSemilla completada.');
  console.log('Cuentas de personal:');
  for (const cuenta of CUENTAS_PERSONAL) {
    console.log(`  ${cuenta.rol.padEnd(10)} ${cuenta.correo}  /  ${cuenta.contrasena}`);
  }
}

main()
  .catch((error) => {
    console.error('Error al sembrar la base de datos:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.close();
  });
