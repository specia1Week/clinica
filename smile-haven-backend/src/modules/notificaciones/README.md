# Módulo notificaciones

Módulo conservado en el código, sin conexión con la API ni con el ciclo de vida de las citas en esta versión.

## Endpoints

Ninguno.

## Invariantes

- El envío es idempotente: el ID del evento es la clave de deduplicación.
- Reintentos con espera creciente y límite de intentos.
- Nunca se envía dentro de una transacción de base de datos.

## Reglas

- Se usa desde otros módulos solo a través de `index.ts`.
- No lee tablas de otros módulos.
