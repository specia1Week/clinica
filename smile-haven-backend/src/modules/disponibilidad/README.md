# Módulo disponibilidad

Días reservables y horarios libres. La disponibilidad se calcula, no se guarda.

## Endpoints

- `GET /disponibilidad?dia=&tratamientoId=`

## Invariantes

- Un horario está libre si no tiene una cita activa (no cancelada).

## Reglas

- Se usa desde otros módulos solo a través de `index.ts`.
- No lee tablas de otros módulos.
