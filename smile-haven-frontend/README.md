# Smile Haven Dental · Frontend

Interfaz web con React 19, TypeScript, Vite 7 y Tailwind CSS v4.

## Requisitos y puesta en marcha

- Node.js 20.19 o superior.
- La API disponible en `http://localhost:3000`; `CORS_ORIGIN` del backend debe permitir `http://localhost:5173`.

```bash
npm ci
npm run dev
```

Abre <http://localhost:5173>. El puerto es fijo para coincidir con CORS. Para iniciar la API, abre otra terminal en `../smile-haven-backend` y ejecuta `npm run dev:api`.

## Scripts

| Comando | Uso |
|---|---|
| `npm run dev` | Servidor local en el puerto 5173 |
| `npm run typecheck` | Verificación de TypeScript |
| `npm run build` | Verificación de tipos y compilación de `dist/` |
| `npm run preview` | Vista local del build |

Este proyecto no define un script de pruebas frontend.

## Pantallas

- Inicio de sesión y registro de pacientes.
- Panel por rol.
- Agenda, ficha y consulta de pacientes para el personal habilitado.
- Reserva de citas y consulta/cancelación de citas propias para pacientes.
- Configuración de tratamientos y reportes para los roles habilitados.

La reserva muestra tratamientos activos, cupos y hora local de llegada; queda por confirmar hasta que recepción la confirme. La lista del paciente vuelve a consultar los estados periódicamente mientras está abierta. No incluye perfil de paciente, cobros, reprogramación del paciente, WhatsApp ni notificaciones.

## Variables de entorno

| Variable | Valor por defecto | Descripción |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000` | Dirección base de la API, sin barra final |

Solo se exponen al navegador variables con prefijo `VITE_`.

## Estructura

```text
src/
├── auth/                 # Sesión, roles y tipos
├── components/           # Componentes compartidos, agenda y controles UI
├── lib/                  # Cliente API, tipos, validación y errores
├── pages/                # Login, registro, panel, agenda, reserva y citas
├── App.tsx               # Rutas protegidas por rol
└── main.tsx              # Entrada de React
```

El access token vive en memoria y la cookie de refresco es HttpOnly.
