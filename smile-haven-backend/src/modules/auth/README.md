# Módulo auth

Login único para todos los roles, registro de pacientes, emisión y rotación de JWT, cierre de sesión.

## Endpoints

- `POST /auth/sesiones`
- `POST /auth/registro`
- `POST /auth/refresco`
- `POST /auth/cierre`
- `GET /auth/yo`

## Invariantes

- El correo es único.
- El hash del token de refresco es único y nunca se guarda en claro.
- Un refresco usado dos veces revoca toda su familia.
- El registro público solo crea cuentas con rol paciente.
- Las cuentas de personal las crea un administrador.

## Reglas

- Se usa desde otros módulos solo a través de `index.ts`.
- No lee tablas de otros módulos.
