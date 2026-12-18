/** Error de negocio con código estable para que el frontend pueda reaccionar. */
export class AppError extends Error {
  constructor(
    public readonly code: string,
    public readonly httpStatus: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const errores = {
  credencialesInvalidas: () => new AppError('CREDENCIALES_INVALIDAS', 401, 'Correo o contraseña incorrectos'),
  tokenVencido: () => new AppError('TOKEN_VENCIDO', 401, 'La sesión venció'),
  sesionRevocada: () => new AppError('SESION_REVOCADA', 401, 'La sesión ya no es válida'),
  noAutenticado: () => new AppError('NO_AUTENTICADO', 401, 'Autenticación requerida'),
  sinPermiso: () => new AppError('SIN_PERMISO', 403, 'No tienes permiso para esta acción'),
  noEncontrado: (mensaje = 'Recurso no encontrado') => new AppError('NO_ENCONTRADO', 404, mensaje),
  citaNoEncontrada: () => new AppError('CITA_NO_ENCONTRADA', 404, 'La cita no existe'),
  horarioNoDisponible: (detalles?: unknown) =>
    new AppError('HORARIO_NO_DISPONIBLE', 409, 'Ese horario ya fue tomado', detalles),
  ajusteEnConflicto: (detalles?: unknown) =>
    new AppError(
      'AJUSTE_EN_CONFLICTO',
      409,
      'El nuevo horario se cruza con otra cita del mismo profesional',
      detalles,
    ),
  fechaInvalida: () => new AppError('FECHA_INVALIDA', 400, 'La fecha debe tener el formato YYYY-MM-DD'),
  claveIdempotenciaEnConflicto: () => new AppError('IDEMPOTENCY_KEY_CONFLICT', 409, 'La clave ya se usó con otra solicitud'),
  correoYaRegistrado: () => new AppError('CORREO_YA_REGISTRADO', 409, 'El correo ya está registrado'),
  conflictoEstado: (mensaje: string) => new AppError('CONFLICTO_ESTADO', 409, mensaje),
  anticipacionInsuficiente: () =>
    new AppError(
      'ANTICIPACION_INSUFICIENTE',
      409,
      'La cita requiere al menos 12 horas de anticipación',
    ),
  limiteCitasActivas: () =>
    new AppError('LIMITE_CITAS_ACTIVAS', 409, 'Ya tienes el máximo de 2 citas activas futuras'),
  tratamientoNombreDuplicado: () =>
    new AppError(
      'TRATAMIENTO_NOMBRE_DUPLICADO',
      409,
      'Ya existe un tratamiento activo con ese nombre',
    ),
  duracionInvalida: () =>
    new AppError(
      'DURACION_INVALIDA',
      422,
      'La duracion debe ser un multiplo de 15 minutos entre 15 y 240',
    ),
  rangoInvalido: (mensaje = 'El rango de fechas es inválido') =>
    new AppError('RANGO_INVALIDO', 422, mensaje),
  validacion: (mensaje = 'Datos de entrada inválidos', detalles?: unknown) =>
    new AppError('VALIDACION_FALLIDA', 400, mensaje, detalles),
  idempotencyKeyRequerida: () =>
    new AppError('IDEMPOTENCY_KEY_REQUERIDA', 400, 'La cabecera Idempotency-Key es obligatoria'),
  cabeceraRequerida: (cabecera: string) =>
    new AppError('CABECERA_REQUERIDA', 400, `La cabecera ${cabecera} es obligatoria`),
  demasiadosIntentos: (mensaje = 'Demasiados intentos, intenta más tarde') =>
    new AppError('DEMASIADOS_INTENTOS', 429, mensaje),
  tipoContenidoNoSoportado: (mensaje = 'El tipo de contenido no está soportado; usa application/json') =>
    new AppError('TIPO_CONTENIDO_NO_SOPORTADO', 415, mensaje),
  servicioNoDisponible: (mensaje = 'Servicio temporalmente no disponible') =>
    new AppError('SERVICIO_NO_DISPONIBLE', 503, mensaje),
  errorInterno: (mensaje = 'Error interno del servidor') =>
    new AppError('ERROR_INTERNO', 500, mensaje),
};
