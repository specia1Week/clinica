import { describe, expect, it } from 'vitest';
import {
  ANTICIPACION_RESERVA_MS,
  cumpleAnticipacionReserva,
  elegirProfesionalConMenosAgenda,
  puedeAgregarCitaActiva,
} from '../../src/modules/citas/domain/reglas-reserva.js';

describe('reglas de reserva del paciente', () => {
  it('exige 12 horas exactas de anticipación respecto a la llegada', () => {
    const ahora = new Date('2026-12-17T12:00:00.000Z');
    expect(cumpleAnticipacionReserva(new Date(ahora.getTime() + ANTICIPACION_RESERVA_MS), ahora)).toBe(true);
    expect(cumpleAnticipacionReserva(new Date(ahora.getTime() + ANTICIPACION_RESERVA_MS - 1), ahora)).toBe(false);
  });

  it('permite hasta dos citas activas futuras', () => {
    expect(puedeAgregarCitaActiva(0)).toBe(true);
    expect(puedeAgregarCitaActiva(1)).toBe(true);
    expect(puedeAgregarCitaActiva(2)).toBe(false);
  });

  it('elige al profesional con menos minutos y desempata por id', () => {
    const elegido = elegirProfesionalConMenosAgenda([
      { profesionalId: 'z', minutosAgendados: 60, valor: 'z' },
      { profesionalId: 'b', minutosAgendados: 30, valor: 'b' },
      { profesionalId: 'a', minutosAgendados: 30, valor: 'a' },
    ]);
    expect(elegido?.valor).toBe('a');
    expect(elegirProfesionalConMenosAgenda([])).toBeNull();
  });
});
