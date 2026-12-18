# Módulo citas

Ciclo de vida de la cita: reservar, confirmar, reprogramar, cancelar y deshacer.

## Endpoints

- `POST /citas  (exige Idempotency-Key)`
- `GET /citas/mias`
- `POST /citas/{id}/confirmacion`
- `POST /citas/{id}/reprogramacion`
- `POST /citas/{id}/cancelacion`
- `POST /citas/{id}/cancelacion/deshacer`

## Invariantes

- Un horario no puede tener dos citas activas (índice único parcial).
- Las reservas de pacientes requieren 12 horas; un paciente mantiene como máximo dos citas activas futuras.
- El cupo se serializa con un bloqueo transaccional de PostgreSQL; una segunda solicitud simultánea recibe `409 HORARIO_NO_DISPONIBLE`.
- El profesional de una reserva de paciente es el disponible con menos minutos agendados ese día.
- Estados válidos: por_confirmar, confirmada, atendiendo, completada, cancelada.
- Si el horario ya fue tomado, responde 409 HORARIO_NO_DISPONIBLE.
- Esta versión no escribe eventos de cita en el outbox.
- El paciente solo opera sobre sus citas; recepción, sobre todas.

## Reglas

- Se usa desde otros módulos solo a través de `index.ts`.
- No lee tablas de otros módulos.
