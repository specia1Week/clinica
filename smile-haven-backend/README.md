# Smile Haven Dental: backend

API modular en Node.js y TypeScript, con PostgreSQL, Prisma 8 y autenticación JWT.

## Puesta en marcha

Requisitos: Node.js 22.18 o superior y PostgreSQL local o una conexión Neon.

1. Copia `.env.example` a `.env` y completa los valores requeridos sin compartir secretos.
2. Instala dependencias con `npm ci`.
3. Si la base todavía no tiene el esquema esperado, revisa primero el plan de migración. Para aplicar migraciones pendientes usa `npm run db:migrate`; confirma el resultado con `npm run db:verify`.
4. Inicia la API con `npm run dev:api`.

La configuración de Neon se toma de `DATABASE_URL`. Confirma la rama configurada antes de aplicar migraciones. Usa una conexión directa para operaciones de esquema.

## Funcionalidad incluida

- Registro e inicio de sesión de pacientes y personal.
- Panel de agenda para recepción, profesionales y administración.
- Pacientes pueden consultar sus citas, reservar por tratamiento y horario disponible, y cancelar con al menos 12 horas de anticipación.
- Las reservas de pacientes quedan `por_confirmar`; recepción o administración las confirma.
- Las reservas se asignan al profesional disponible con menos minutos agendados ese día.
- Catálogo de tratamientos, disponibilidad, pacientes y reportes según rol.
- WhatsApp y notificaciones quedan fuera de esta versión. El worker y scheduler no se arrancan y las citas no generan eventos de outbox.

## Estructura

- `src/entrypoints/`: punto de entrada de la API y procesos conservados sin scripts de arranque.
- `src/modules/`: auth, agenda, catálogo, citas, disponibilidad, notificaciones, pacientes y reportes.
- `src/shared/`: utilidades comunes.
- `src/prisma/`: contrato de datos y cliente.
- `migrations/app/`: migraciones del contrato de la aplicación.

## Comandos

| Comando | Uso |
|---|---|
| `npm run dev:api` | Inicia la API local |
| `npm run typecheck` | Verifica TypeScript |
| `npm test` | Ejecuta pruebas unitarias |
| `npm run db:verify` | Compara el esquema configurado con el contrato |

Las reservas requieren la cabecera `Idempotency-Key`. Los errores de la API incluyen un código estable.
