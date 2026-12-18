import type { RolUsuario } from '../domain/tipos.js';

export interface EventoCuentaRegistrada {
  tipo: 'auth.cuenta_registrada';
  cuentaId: string;
  rol: RolUsuario;
}

export interface EventoFamiliaRevocada {
  tipo: 'auth.familia_revocada';
  cuentaId: string;
  familiaId: string;
  motivo: 'reuso_token' | 'cierre_sesion' | 'expiracion';
}
