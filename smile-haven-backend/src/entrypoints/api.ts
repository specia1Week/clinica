import { env } from '../config/env.js';
import { registrarRutasAgenda } from '../modules/agenda/http/routes.js';
import { registrarRutasAuth } from '../modules/auth/index.js';
import { registrarRutasCatalogo } from '../modules/catalogo/http/routes.js';
import { registrarRutasCitas } from '../modules/citas/http/routes.js';
import { registrarRutasDisponibilidad } from '../modules/disponibilidad/http/routes.js';
import { registrarRutasPacientes } from '../modules/pacientes/http/routes.js';
import { registrarRutasReportes } from '../modules/reportes/http/routes.js';
import { db } from '../prisma/db.js';
import { crearServidorApi } from '../shared/http/server.js';
import { logger } from '../shared/logging/logger.js';

const app = await crearServidorApi([
  registrarRutasAuth,
  registrarRutasCatalogo,
  registrarRutasPacientes,
  registrarRutasAgenda,
  registrarRutasDisponibilidad,
  registrarRutasCitas,
  registrarRutasReportes,
]);

const cerrar = async (senal: string): Promise<void> => {
  logger.info({ senal }, 'Cerrando servidor API');
  await app.close();
  await db.close();
  process.exit(0);
};

process.once('SIGINT', () => {
  void cerrar('SIGINT');
});
process.once('SIGTERM', () => {
  void cerrar('SIGTERM');
});

await app.listen({ port: env.PORT, host: '0.0.0.0' });
logger.info({ puerto: env.PORT }, 'API de Smile Haven Dental escuchando');
