import { randomBytes } from 'node:crypto';

/**
 * Genera un identificador UUIDv7 (RFC 9562) ordenable por tiempo.
 */
export function uuidv7(): string {
  const bytes = randomBytes(16);
  const ahoraMs = BigInt(Date.now());

  bytes[0] = Number((ahoraMs >> 40n) & 0xffn);
  bytes[1] = Number((ahoraMs >> 32n) & 0xffn);
  bytes[2] = Number((ahoraMs >> 24n) & 0xffn);
  bytes[3] = Number((ahoraMs >> 16n) & 0xffn);
  bytes[4] = Number((ahoraMs >> 8n) & 0xffn);
  bytes[5] = Number(ahoraMs & 0xffn);

  // Versión 7 (0111)
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x70;
  // Variante RFC 4122/9562 (10xx)
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;

  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}
