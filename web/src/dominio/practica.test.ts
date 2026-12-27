import { describe, expect, it } from 'vitest';
import { estadoMundo, pendientes } from './camino';
import type { Ejercicio } from './ejercicio';
import { sumarDias } from './fechas';
import { anotar, nuevoNivel, paraHoy, problemaDelDia, siguienteLibre } from './practica';
import { PROGRESO_VACIO, type Progreso } from './progreso';

const ej = (id: string, nivel = 600): Ejercicio => ({ id, nivel, fen: '', previa: '', solucion: [], tema: 'fork' });
const HOY = '2026-12-31';

describe('camino', () => {
  const m1 = { numero: 1, ejercicios: [ej('a'), ej('b')] };
  const m2 = { numero: 2, ejercicios: [ej('c')] };
  const con = (resueltos: string[], jefesVencidos: number[] = []): Progreso => ({ ...PROGRESO_VACIO, resueltos, jefesVencidos });
  it('el jefe se puede retar solo con todos los problemas superados', () => {
    expect(estadoMundo(m1, con(['a']))).toBe('entrenando');
    expect(pendientes(m1, con(['a'])).map((e) => e.id)).toEqual(['b']);
    expect(estadoMundo(m1, con(['a', 'b']))).toBe('jefe-listo');
  });
  it('el mundo siguiente se abre al vencer al jefe, no antes', () => {
    expect(estadoMundo(m2, con(['a', 'b', 'c']))).toBe('cerrado');
    expect(estadoMundo(m2, con([], [1]))).toBe('entrenando');
    expect(estadoMundo(m1, con([], [1]))).toBe('superado');
  });
  it('un mundo sin problemas no deja retar al jefe', () => {
    expect(estadoMundo({ numero: 1, ejercicios: [] }, PROGRESO_VACIO)).toBe('entrenando');
  });
});

describe('monedas', () => {
  it('da más a la primera y nada por repetir', () => {
    const limpio = anotar(PROGRESO_VACIO, ej('a'), 'mundo', true, HOY);
    expect(limpio.monedas).toBe(10);
    expect(anotar(limpio, ej('a'), 'mundo', true, HOY).monedas).toBe(10);
    expect(anotar(PROGRESO_VACIO, ej('a'), 'libre', false, HOY).monedas).toBe(3);
  });
  it('el del día vale 30 o 10, una vez al día, aunque ya lo hubieras resuelto', () => {
    const p = { ...PROGRESO_VACIO, resueltos: ['a'] };
    const hecho = anotar(p, ej('a'), 'dia', true, HOY);
    expect([hecho.monedas, hecho.dia]).toEqual([30, HOY]);
    expect(anotar(hecho, ej('a'), 'dia', true, HOY).monedas).toBe(30);
    expect(anotar(p, ej('a'), 'dia', false, HOY).monedas).toBe(10);
  });
  it('repasar no da monedas', () => {
    expect(anotar(PROGRESO_VACIO, ej('a'), 'repaso', true, HOY).monedas).toBe(0);
  });
});

describe('repaso', () => {
  it('lo fallado vuelve al día siguiente, a los 3 días y a los 7, y luego se va', () => {
    let p = anotar(PROGRESO_VACIO, ej('a'), 'mundo', false, HOY);
    expect(p.repasos).toEqual([{ id: 'a', vuelta: 0, toca: '2027-01-01' }]);
    expect([paraHoy(p, HOY), paraHoy(p, '2027-01-01')]).toEqual([[], ['a']]);
    p = anotar(p, ej('a'), 'repaso', true, '2027-01-01');
    expect(p.repasos[0]?.toca).toBe('2027-01-04');
    p = anotar(p, ej('a'), 'repaso', true, '2027-01-04');
    expect(p.repasos[0]?.toca).toBe('2027-01-11');
    expect(anotar(p, ej('a'), 'repaso', true, '2027-01-11').repasos).toEqual([]);
  });
  it('fallar un repaso empieza de nuevo y acertar fuera de él no lo adelanta', () => {
    const p: Progreso = { ...PROGRESO_VACIO, resueltos: ['a'], repasos: [{ id: 'a', vuelta: 2, toca: HOY }] };
    expect(anotar(p, ej('a'), 'repaso', false, HOY).repasos).toEqual([{ id: 'a', vuelta: 0, toca: '2027-01-01' }]);
    expect(anotar(p, ej('a'), 'mundo', true, HOY).repasos).toEqual(p.repasos);
  });
});

describe('nivel', () => {
  it('se mueve más cuanto más sorprende el resultado y no se sale de los límites', () => {
    expect([nuevoNivel(600, 600, true), nuevoNivel(600, 600, false)]).toEqual([616, 584]);
    expect(nuevoNivel(600, 1000, true)).toBeGreaterThan(nuevoNivel(600, 600, true));
    expect([nuevoNivel(300, 300, false), nuevoNivel(2800, 2800, true)]).toEqual([300, 2800]);
  });
  it('solo cuenta la primera vez que resuelves un problema', () => {
    const p = anotar(PROGRESO_VACIO, ej('a'), 'mundo', true, HOY);
    expect(anotar(p, ej('a'), 'repaso', false, HOY).nivel).toBe(p.nivel);
  });
});

describe('elección', () => {
  const muchos = Array.from({ length: 100 }, (_, i) => ej(`p${String(i)}`, 400 + i * 10));
  it('el del día es el mismo para la misma fecha y no se repite hasta agotarlos', () => {
    const dias = Array.from({ length: 50 }, (_, i) => problemaDelDia(muchos, sumarDias(HOY, i))?.id);
    expect(problemaDelDia(muchos, HOY)?.id).toBe(dias[0]);
    expect(new Set(dias).size).toBe(50);
  });
  it('el libre es de tu nivel y sin resolver', () => {
    const p = { ...PROGRESO_VACIO, resueltos: ['p20'] };
    for (const azar of [0, 0.5, 0.999, 1]) {
      const e = siguienteLibre(muchos, p, azar);
      expect(e?.id).not.toBe('p20');
      expect(Math.abs((e?.nivel ?? 0) - 600)).toBeLessThanOrEqual(70);
    }
    expect(siguienteLibre([ej('a')], { ...PROGRESO_VACIO, resueltos: ['a'] }, 0)).toBeUndefined();
  });
});
