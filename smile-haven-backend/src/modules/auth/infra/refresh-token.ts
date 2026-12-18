import { createHash, randomBytes } from 'node:crypto';

/**
 * Genera un token de refresco opaco de 256 bits (32 bytes aleatorios)
 * y su hash SHA-256 para almacenamiento seguro.
 */
export function generarTokenRefrescoOpaco(): { plano: string; hash: string } {
  const plano = randomBytes(32).toString('base64url');
  return {
    plano,
    hash: hashearTokenRefresco(plano),
  };
}

export function hashearTokenRefresco(tokenPlano: string): string {
  return createHash('sha256').update(tokenPlano).digest('hex');
}
