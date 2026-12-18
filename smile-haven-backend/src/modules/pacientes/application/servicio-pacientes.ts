import { errores } from '../../../shared/errors/app-error.js';
import { uuidv7 } from '../../../shared/ids/uuid.js';
import { ahoraUtc } from '../../../shared/time/utc.js';
import { conTransaccion, type DbTx } from '../../../shared/db/transaction.js';
import {
  capitalizarNombreVisible,
  claveBusquedaNombre,
  esquemaApellido,
  esquemaApellidoOpcional,
  esquemaCelularBoliviano,
  esquemaNombre,
  nombreCompleto as construirNombreCompleto,
  normalizarTextoNombre,
  type PerfilPaciente,
} from '../domain/validaciones.js';
import {
  actualizarPacientePorId,
  buscarPacientePorId,
  buscarPacientesRepo,
  insertarPaciente,
} from '../infra/paciente-repo.js';

function normalizarParaGuardar(nombre: string, apellido: string) {
  const n = capitalizarNombreVisible(nombre);
  const a = capitalizarNombreVisible(apellido);
  return {
    nombre: n,
    apellido: a,
    nombreCompleto: construirNombreCompleto(n, a),
    nombreBusqueda: claveBusquedaNombre(n, a),
  };
}

export async function crearPacienteEnTx(
  tx: DbTx,
  entrada: { nombre: string; apellido?: string; celular: string },
): Promise<PerfilPaciente> {
  const nombre = esquemaNombre.parse(entrada.nombre);
  // apellido vacío solo se permite para registros legados existentes; nuevos deben proveerlo.
  const apellido = entrada.apellido === undefined ? '' : esquemaApellido.parse(entrada.apellido);
  const celular = esquemaCelularBoliviano.parse(entrada.celular);
  const norm = normalizarParaGuardar(nombre, apellido);
  return insertarPaciente(tx, {
    id: uuidv7(),
    ...norm,
    celular,
    creadoEn: ahoraUtc(),
  });
}

export async function crearPaciente(entrada: {
  nombre: string;
  apellido: string;
  celular: string;
}): Promise<PerfilPaciente> {
  return conTransaccion((tx) => crearPacienteEnTx(tx, entrada));
}

export async function buscarPacientes(
  consulta: string | undefined,
): Promise<PerfilPaciente[]> {
  return buscarPacientesRepo(consulta);
}

export async function obtenerPacientePorId(pacienteId: string): Promise<PerfilPaciente> {
  const paciente = await buscarPacientePorId(pacienteId);
  if (!paciente) {
    throw errores.noEncontrado('Paciente no encontrado');
  }
  return paciente;
}

export async function actualizarPerfilPaciente(
  pacienteId: string,
  entrada: { nombre?: string | undefined; apellido?: string | undefined; celular?: string | undefined },
): Promise<PerfilPaciente> {
  const actual = await obtenerPacientePorId(pacienteId);
  const nombre = entrada.nombre !== undefined ? esquemaNombre.parse(entrada.nombre) : actual.nombre;
  const apellido = entrada.apellido !== undefined ? esquemaApellidoOpcional.parse(entrada.apellido) : actual.apellido;
  const celular = entrada.celular !== undefined ? esquemaCelularBoliviano.parse(entrada.celular) : actual.celular;
  const norm = normalizarParaGuardar(nombre, apellido);

  const actualizado = await actualizarPacientePorId(pacienteId, { ...norm, celular });
  if (!actualizado) {
    throw errores.noEncontrado('Paciente no encontrado');
  }
  return actualizado;
}
