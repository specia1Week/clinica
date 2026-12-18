import { AsyncLocalStorage } from 'node:async_hooks';
import pino from 'pino';
import { env } from '../../config/env.js';

interface TraceStore {
  traceId: string;
}

const traceStorage = new AsyncLocalStorage<TraceStore>();

export function obtenerTraceId(): string | undefined {
  return traceStorage.getStore()?.traceId;
}

export function conTraza<T>(traceId: string, fn: () => T): T {
  return traceStorage.run({ traceId }, fn);
}

export const logger = pino({
  level: env.NODE_ENV === 'test' ? 'silent' : 'info',
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'contrasena',
      'contrasenaHash',
      'password',
      'token',
      'refreshToken',
    ],
    censor: '[REDACTADO]',
  },
  mixin() {
    const traceId = obtenerTraceId();
    return traceId ? { traceId } : {};
  },
});

export type AppLogger = typeof logger;
