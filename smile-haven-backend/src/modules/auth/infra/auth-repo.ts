import { db, type DbOrTx, type DbTx } from '../../../shared/db/transaction.js';
import type { RolUsuario } from '../domain/tipos.js';

export interface CuentaRegistro {
  id: string;
  pacienteId: string | null;
  correo: string;
  contrasenaHash: string;
  rol: RolUsuario;
  ultimoAcceso: Date | null;
  creadoEn: Date;
}

export interface TokenRefrescoRegistro {
  id: string;
  cuentaId: string;
  familiaId: string;
  hash: string;
  creadoEn: Date;
  expiraEn: Date;
  familiaExpiraEn: Date;
  usadoEn: Date | null;
  revocadoEn: Date | null;
}

export async function buscarCuentaPorCorreo(
  correo: string,
  executor: DbOrTx = db,
): Promise<CuentaRegistro | null> {
  return executor.orm.public.Cuenta.first({ correo });
}

export async function buscarCuentaPorId(
  id: string,
  executor: DbOrTx = db,
): Promise<CuentaRegistro | null> {
  return executor.orm.public.Cuenta.first({ id });
}

export async function crearCuenta(
  tx: DbTx,
  datos: {
    id: string;
    pacienteId: string | null;
    correo: string;
    contrasenaHash: string;
    rol: RolUsuario;
    creadoEn: Date;
  },
): Promise<CuentaRegistro> {
  return tx.orm.public.Cuenta.create(datos);
}

export async function actualizarUltimoAcceso(
  tx: DbTx,
  cuentaId: string,
  fecha: Date,
): Promise<void> {
  await tx.orm.public.Cuenta.where({ id: cuentaId }).update({ ultimoAcceso: fecha });
}

export async function crearTokenRefresco(
  tx: DbTx,
  datos: {
    id: string;
    cuentaId: string;
    familiaId: string;
    hash: string;
    creadoEn: Date;
    expiraEn: Date;
    familiaExpiraEn: Date;
  },
): Promise<TokenRefrescoRegistro> {
  return tx.orm.public.TokenRefresco.create(datos);
}

export async function bloquearTokenRefrescoPorHash(
  tx: DbTx,
  hash: string,
): Promise<TokenRefrescoRegistro | null> {
  return tx.orm.public.TokenRefresco.where({ hash }).forUpdate().first();
}

export async function buscarTokenRefrescoPorHash(
  hash: string,
  executor: DbOrTx = db,
): Promise<TokenRefrescoRegistro | null> {
  return executor.orm.public.TokenRefresco.first({ hash });
}

export async function marcarTokenRefrescoUsado(
  tx: DbTx,
  tokenId: string,
  usadoEn: Date,
): Promise<void> {
  await tx.orm.public.TokenRefresco.where({ id: tokenId }).update({ usadoEn });
}

export async function revocarFamiliaTokens(
  tx: DbTx,
  familiaId: string,
  revocadoEn: Date,
): Promise<void> {
  await tx.orm.public.TokenRefresco
    .where((t) => t.familiaId.eq(familiaId))
    .where((t) => t.revocadoEn.isNull())
    .updateAll({ revocadoEn });
}
