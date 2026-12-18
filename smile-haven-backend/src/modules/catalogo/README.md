# Módulo catalogo

Tratamientos y profesionales (lectura).

## Endpoints

- `GET /tratamientos`
- `GET /profesionales`

## Invariantes

- La duración del tratamiento es mayor que 0.

## Reglas

- Se usa desde otros módulos solo a través de `index.ts`.
- No lee tablas de otros módulos.
