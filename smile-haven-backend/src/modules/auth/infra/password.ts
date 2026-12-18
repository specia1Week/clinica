import argon2 from 'argon2';

let dummyHashPromesa: Promise<string> | null = null;

function obtenerDummyHash(): Promise<string> {
  if (!dummyHashPromesa) {
    dummyHashPromesa = argon2.hash('dummy-contrasena-smile-haven-timing', {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1,
    });
  }
  return dummyHashPromesa;
}

export async function hashearContrasena(contrasenaPlana: string): Promise<string> {
  return argon2.hash(contrasenaPlana, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });
}

export async function verificarContrasena(
  contrasenaHash: string,
  contrasenaPlana: string,
): Promise<boolean> {
  try {
    return await argon2.verify(contrasenaHash, contrasenaPlana);
  } catch {
    return false;
  }
}

export async function simularVerificacionDummy(contrasenaPlana: string): Promise<void> {
  const dummy = await obtenerDummyHash();
  await verificarContrasena(dummy, contrasenaPlana);
}
