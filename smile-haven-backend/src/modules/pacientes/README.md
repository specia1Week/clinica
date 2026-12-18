# Módulo pacientes

Datos del paciente autenticado.

## Endpoints

- `GET /pacientes/yo`
- `PATCH /pacientes/yo`

## Invariantes

- Un paciente solo ve y edita su propio perfil.
- El celular se valida con el formato boliviano (+591, 8 dígitos que empiezan con 6 o 7).

## Reglas

- Se usa desde otros módulos solo a través de `index.ts`.
- No lee tablas de otros módulos.
