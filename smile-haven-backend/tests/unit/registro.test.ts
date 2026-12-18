import { describe, expect, it } from 'vitest';
import casos from './casos-registro.json' with { type: 'json' };
import {
  capitalizarNombreVisible,
  claveBusquedaNombre,
  escaparPatronLike,
  normalizarCelularE164,
  normalizarCorreo,
  validarCelular,
  validarCorreo,
  validarNombre,
} from '../../src/modules/pacientes/domain/validaciones.js';

describe('celular', () => {
  for (const caso of casos.celular) {
    it(`${caso.nombre}: ${JSON.stringify(caso.entrada)}`, () => {
      expect(validarCelular(caso.entrada)?.codigo ?? null).toBe(caso.codigo);
    });
  }

  it('normaliza los casos válidos a E.164', () => {
    for (const caso of casos.celular.filter((c) => c.codigo === null)) {
      expect(normalizarCelularE164(caso.entrada)).toBe('+59171234567');
    }
  });
});

describe('correo', () => {
  for (const caso of casos.correo) {
    it(`${caso.nombre}: ${JSON.stringify(caso.entrada)}`, () => {
      expect(validarCorreo(caso.entrada)?.codigo ?? null).toBe(caso.codigo);
    });
  }

  it('recorta y pasa a minúsculas', () => {
    const caso = casos.correo.find((c) => c.normalizado);
    expect(caso).toBeDefined();
    expect(normalizarCorreo(caso!.entrada)).toBe(caso!.normalizado);
  });
});

describe('nombre y apellido', () => {
  for (const campo of ['nombre', 'apellido'] as const) {
    for (const caso of casos[campo]) {
      it(`${campo} — ${caso.nombre}: ${JSON.stringify(caso.entrada)}`, () => {
        expect(validarNombre(caso.entrada, campo)?.codigo ?? null).toBe(caso.codigo);
      });
    }
  }
});

describe('normalización de nombres', () => {
  for (const caso of casos.normalizacion) {
    it(`${JSON.stringify(caso.entrada)} -> ${JSON.stringify(caso.esperado)}`, () => {
      expect(capitalizarNombreVisible(caso.entrada)).toBe(caso.esperado);
    });
  }
});

describe('nombreBusqueda', () => {
  for (const caso of casos.busqueda) {
    it(`${JSON.stringify(caso.partes)} -> ${JSON.stringify(caso.esperado)}`, () => {
      expect(claveBusquedaNombre(...caso.partes)).toBe(caso.esperado);
    });
  }

  it('María, maria y MARÍA dan el mismo valor', () => {
    const valores = casos.busqueda.map((c) => claveBusquedaNombre(...c.partes));
    expect(new Set(valores).size).toBe(1);
  });
});

describe('escape de comodines en la búsqueda de pacientes', () => {
  it('escape % y _', () => {
    expect(escaparPatronLike('50%_')).toBe('50\\%\\_');
    expect(escaparPatronLike('a%b_c')).toBe('a\\%b\\_c');
    expect(escaparPatronLike('María')).toBe('María');
  });
});
