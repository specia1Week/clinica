# Decisiones de esta versión

WhatsApp y las notificaciones quedan fuera del alcance de esta versión.

Se desconectaron del producto:

- El registro de `GET /notificaciones` en la API.
- Los scripts npm para iniciar el worker y el scheduler.
- La escritura de eventos de citas en outbox.
- Las consultas y el campo `ultimoMensajeFallido` en agenda y detalle de cita.
- La lectura y presentación de notificaciones en el frontend.

El módulo de notificaciones, sus tablas y columnas se conservan para una versión futura. No se eliminaron migraciones ni se modificaron datos.
