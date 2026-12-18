# Módulo agenda

Vista de lectura por día para recepción y profesionales.

## Endpoints

- `GET /agenda?dia=`

## Invariantes

- Solo roles recepcion, profesional y admin.
- Lee citas a través del servicio de lectura del módulo citas, nunca sus tablas.

## Reglas

- Se usa desde otros módulos solo a través de `index.ts`.
- No lee tablas de otros módulos.
